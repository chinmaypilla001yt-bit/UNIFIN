/**
 * Dependency-free PDF text extraction.
 *
 * Handles the uncompressed streams written by this demo's generator, plus
 * FlateDecode streams from other PDFs (best effort). Text is reconstructed into
 * visual lines using the text-matrix operators, which is enough for the tables
 * the demo parses. Scanned/image-only PDFs yield no text — callers must say so.
 */

function latin1(bytes: Uint8Array): string {
  let out = "";
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return out;
}

function decodePdfString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const c = raw[i];
    if (c !== "\\") {
      out += c;
      continue;
    }
    const n = raw[++i];
    if (n === undefined) break;
    switch (n) {
      case "n": out += "\n"; break;
      case "r": out += "\r"; break;
      case "t": out += "\t"; break;
      case "b": out += "\b"; break;
      case "f": out += "\f"; break;
      case "(": out += "("; break;
      case ")": out += ")"; break;
      case "\\": out += "\\"; break;
      case "\n": break;
      default: {
        if (n >= "0" && n <= "7") {
          let oct = n;
          while (oct.length < 3 && raw[i + 1] >= "0" && raw[i + 1] <= "7") oct += raw[++i];
          out += String.fromCharCode(parseInt(oct, 8));
        } else out += n;
      }
    }
  }
  return out;
}

async function inflate(data: Uint8Array): Promise<Uint8Array | null> {
  try {
    const ds = new DecompressionStream("deflate");
    const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(ds);
    const buf = await new Response(stream).arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    try {
      const ds = new DecompressionStream("deflate-raw");
      const stream = new Blob([data as unknown as BlobPart]).stream().pipeThrough(ds);
      const buf = await new Response(stream).arrayBuffer();
      return new Uint8Array(buf);
    } catch {
      return null;
    }
  }
}

interface Entry {
  x: number;
  y: number;
  text: string;
}

function streamText(content: string): string {
  const token =
    /BT|ET|(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+(-?[\d.]+)\s+Tm|(-?[\d.]+)\s+(-?[\d.]+)\s+(?:Td|TD)|(T\*)|\(((?:\\.|[^\\()])*)\)\s*Tj|\[((?:\\.|[^\[\]\\])*)\]\s*TJ/g;

  let tx = 0;
  let ty = 0;
  let lead = 0;
  const entries: Entry[] = [];

  for (const m of content.matchAll(token)) {
    const [full] = m;
    if (full === "BT") {
      tx = 0;
      ty = 0;
      continue;
    }
    if (full === "ET") continue;
    if (m[1] !== undefined) {
      tx = Number(m[5]);
      ty = Number(m[6]);
      continue;
    }
    if (m[7] !== undefined) {
      tx += Number(m[7]);
      ty += Number(m[8]);
      lead = -Number(m[8]);
      continue;
    }
    if (full === "T*") {
      ty -= lead || 12;
      continue;
    }
    if (m[10] !== undefined) {
      const text = decodePdfString(m[10]);
      if (text.trim()) entries.push({ x: tx, y: ty, text });
      continue;
    }
    if (m[11] !== undefined) {
      const parts = m[11].matchAll(/\(((?:\\.|[^\\()])*)\)|(-?[\d.]+)/g);
      let text = "";
      for (const p of parts) {
        if (p[1] !== undefined) text += decodePdfString(p[1]);
        else if (p[2] !== undefined && Number(p[2]) < -180) text += " ";
      }
      if (text.trim()) entries.push({ x: tx, y: ty, text: text.trim() });
    }
  }

  if (!entries.length) return "";

  // Group entries that share a baseline into visual lines.
  entries.sort((a, b) => b.y - a.y || a.x - b.x);
  const lines: { y: number; parts: Entry[] }[] = [];
  for (const e of entries) {
    const line = lines.find((l) => Math.abs(l.y - e.y) <= 1.8);
    if (line) line.parts.push(e);
    else lines.push({ y: e.y, parts: [e] });
  }
  return lines
    .map((l) => {
      const parts = l.parts.sort((a, b) => a.x - b.x);
      let out = "";
      let prevEnd = -Infinity;
      for (const p of parts) {
        const gap = p.x - prevEnd;
        if (out && gap > 8) out += "   ";
        else if (out && gap > 1.5) out += " ";
        out += p.text;
        prevEnd = p.x + p.text.length * 2.6;
      }
      return out.trim();
    })
    .filter(Boolean)
    .join("\n");
}

export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const bin = latin1(bytes);
  if (!bin.startsWith("%PDF")) throw new Error("Not a PDF file");

  const streams: { obj: number; body: string }[] = [];
  const streamRe = /stream\r?\n/g;
  let match: RegExpExecArray | null;

  while ((match = streamRe.exec(bin))) {
    const start = match.index + match[0].length;
    const before = bin.slice(Math.max(0, match.index - 600), match.index);
    const dictStart = before.lastIndexOf("<<");
    const dict = dictStart >= 0 ? before.slice(dictStart) : "";
    const lengthMatch = /\/Length\s+(\d+)/.exec(dict);
    let end: number;

    if (lengthMatch) {
      const declared = Number(lengthMatch[1]);
      end = start + declared;
      if (end > bin.length || !bin.slice(end, end + 20).includes("endstream")) {
        const alt = bin.indexOf("endstream", start);
        end = alt >= 0 ? alt : Math.min(bin.length, start + declared);
      }
    } else {
      const alt = bin.indexOf("endstream", start);
      end = alt >= 0 ? alt : bin.length;
    }

    const objMatch = /(\d+)\s+0\s+obj\s*$/.exec(before.slice(0, dictStart >= 0 ? dictStart : undefined));
    const obj = objMatch ? Number(objMatch[1]) : streams.length + 1;

    let body = bin.slice(start, Math.max(start, end));
    if (/\/FlateDecode/.test(dict)) {
      const inflated = await inflate(Uint8Array.from(body, (ch) => ch.charCodeAt(0) & 0xff));
      if (!inflated) {
        streamRe.lastIndex = end;
        continue;
      }
      body = latin1(inflated);
    }
    streams.push({ obj, body });
    streamRe.lastIndex = Math.max(end, start);
  }

  streams.sort((a, b) => a.obj - b.obj);
  const pages = streams.map((s) => streamText(s.body)).filter((t) => t.trim().length > 0);
  return pages.join("\n\n");
}
