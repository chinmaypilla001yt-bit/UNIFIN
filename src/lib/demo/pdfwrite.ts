/**
 * Minimal, dependency-free PDF writer.
 *
 * Produces a real PDF 1.4 document with Helvetica base-14 fonts, page numbers,
 * tables and rules. Content streams are deliberately uncompressed so the demo's
 * own extractor can read back exactly what was written (download → upload).
 */

export type Align = "l" | "r" | "c";

export type Block =
  | { t: "h1"; text: string }
  | { t: "h2"; text: string }
  | { t: "h3"; text: string }
  | { t: "p"; text: string }
  | { t: "bullets"; items: string[] }
  | { t: "kv"; rows: [string, string][] }
  | { t: "table"; head: string[]; rows: (string | number)[][]; align?: Align[]; weights?: number[] }
  | { t: "pre"; lines: string[] }
  | { t: "note"; text: string }
  | { t: "spacer"; h: number };

export interface PdfDoc {
  title: string;
  subtitle?: string;
  meta?: [string, string][];
  blocks: Block[];
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 46;
const CONTENT_W = PAGE_W - M * 2;
const FOOTER_H = 30;

type RGB = [number, number, number];

const INK: RGB = [0.13, 0.14, 0.17];
const MUTED: RGB = [0.42, 0.44, 0.48];
const AMBER: RGB = [0.68, 0.5, 0.18];
const RULE: RGB = [0.8, 0.81, 0.84];

interface Line {
  x: number;
  y: number;
  size: number;
  font: 0 | 1 | 2 | 3;
  text: string;
  color: RGB;
}
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: RGB;
  stroke?: RGB;
}
interface Page {
  lines: Line[];
  rects: Rect[];
}

/** Approximate Helvetica advance widths (1/1000 em). */
function charWidth(ch: string): number {
  const c = ch.charCodeAt(0);
  if (c === 32) return 278;
  if (c >= 48 && c <= 57) return 556;
  if (",.:;'".includes(ch)) return 278;
  if ("()[]/".includes(ch)) return 333;
  if (ch === "-") return 333;
  if (ch === "%") return 889;
  if (c >= 65 && c <= 90) return "MW".includes(ch) ? 833 : "IJ".includes(ch) ? 300 : 667;
  if (c >= 97 && c <= 122) return "ilj".includes(ch) ? 240 : "ftr".includes(ch) ? 330 : "mw".includes(ch) ? 790 : 500;
  return 500;
}

export function textWidth(text: string, size: number): number {
  let w = 0;
  for (const ch of text) w += charWidth(ch);
  return (w * size) / 1000;
}

function wrap(text: string, size: number, maxW: number): string[] {
  const words = enc(text).split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (textWidth(next, size) <= maxW || !cur) cur = next;
    else {
      out.push(cur);
      cur = w;
    }
  }
  if (cur) out.push(cur);
  return out;
}

/** Map typographic characters to WinAnsi-safe ASCII and escape PDF syntax. */
export function enc(s: string): string {
  return String(s ?? "")
    .replace(/₹/g, "INR ")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/×/g, "x")
    .replace(/•/g, "-")
    .replace(/→/g, "->")
    .replace(/[✓✔]/g, "OK")
    .replace(/▲/g, "^")
    .replace(/[^\x20-\x7E\n]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function hex(c: RGB): string {
  return c.map((v) => v.toFixed(3)).join(" ");
}

export function createPdf(doc: PdfDoc): Uint8Array {
  const pages: Page[] = [];
  let page: Page = { lines: [], rects: [] };
  pages.push(page);
  let y = PAGE_H - M;

  const addPage = () => {
    page = { lines: [], rects: [] };
    pages.push(page);
    y = PAGE_H - M - 30;
  };

  const space = (h: number) => {
    y -= h;
  };

  const ensure = (h: number) => {
    if (y - h < M + FOOTER_H) addPage();
  };

  const drawText = (text: string, opts: { size: number; font?: 0 | 1 | 2 | 3; color?: RGB; x?: number; indent?: number }) => {
    ensure(opts.size + 3);
    page.lines.push({
      x: opts.x ?? M + (opts.indent ?? 0),
      y: y - opts.size,
      size: opts.size,
      font: opts.font ?? 0,
      text,
      color: opts.color ?? INK,
    });
  };

  const paragraph = (text: string, size: number, leading: number, color: RGB, indent = 0) => {
    const lines = wrap(text, size, CONTENT_W - indent);
    for (const ln of lines) {
      drawText(ln, { size, color, indent });
      y -= leading;
    }
  };

  const drawTable = (block: Extract<Block, { t: "table" }>) => {
    const cols = block.head.length;
    const weights = block.weights ?? block.head.map((_, i) => (i === 0 ? 2.4 : 1));
    const total = weights.reduce((a, b) => a + b, 0);
    const widths = weights.map((w) => (w / total) * CONTENT_W);
    const aligns: Align[] = block.align ?? block.head.map((_, i) => (i === 0 ? "l" : "r"));
    const fontSize = 8.3;
    const pad = 8;
    const rowLeading = 10.4;

    const layoutRow = (cells: (string | number)[], bold: boolean) => {
      const cellLines = cells.map((c, i) => wrap(String(c ?? ""), fontSize, widths[i] - pad * 2));
      const height = Math.max(...cellLines.map((l) => l.length)) * rowLeading + 6;
      return { cellLines, height, bold };
    };

    const drawRow = (cells: (string | number)[], bold: boolean, shade?: RGB) => {
      const { cellLines, height } = layoutRow(cells, bold);
      ensure(height);
      const top = y;
      if (shade) page.rects.push({ x: M, y: top - height, w: CONTENT_W, h: height, fill: shade });
      let x = M;
      cellLines.forEach((lines, i) => {
        let ty = top - 3;
        const align = aligns[i] ?? "l";
        for (const ln of lines) {
          const w = textWidth(ln, fontSize);
          const tx = align === "r" ? x + widths[i] - pad - w : align === "c" ? x + (widths[i] - w) / 2 : x + pad;
          page.lines.push({ x: tx, y: ty - fontSize, size: fontSize, font: bold ? 1 : 0, text: ln, color: INK });
          ty -= rowLeading;
        }
        x += widths[i];
      });
      y -= height;
    };

    ensure(24);
    // header band
    const headHeight = 18;
    page.rects.push({ x: M, y: y - headHeight, w: CONTENT_W, h: headHeight, fill: [0.94, 0.94, 0.95] });
    let hx = M;
    block.head.forEach((h, i) => {
      const label = h.toUpperCase();
      const w = textWidth(label, 7.4);
      const tx = aligns[i] === "r" ? hx + widths[i] - pad - w : hx + pad;
      page.lines.push({ x: tx, y: y - 12.5, size: 7.4, font: 1, text: label, color: MUTED });
      hx += widths[i];
    });
    y -= headHeight;
    page.rects.push({ x: M, y, w: CONTENT_W, h: 0.6, stroke: RULE });

    block.rows.forEach((row, idx) => {
      drawRow(row, false, idx % 2 === 1 ? [0.982, 0.982, 0.988] : undefined);
      page.rects.push({ x: M, y, w: CONTENT_W, h: 0.4, stroke: [0.88, 0.89, 0.91] });
    });
    y -= 10;
  };

  // ---- cover header ----
  if (doc.subtitle) {
    page.lines.push({ x: M, y: y - 8, size: 7.6, font: 1, text: enc(doc.subtitle.toUpperCase()), color: AMBER });
    y -= 18;
  }
  for (const ln of wrap(doc.title, 19, CONTENT_W)) {
    page.lines.push({ x: M, y: y - 19, size: 19, font: 1, text: ln, color: INK });
    y -= 24;
  }
  y -= 4;
  page.rects.push({ x: M, y, w: 64, h: 2.2, fill: AMBER });
  y -= 14;

  if (doc.meta?.length) {
    for (const [k, v] of doc.meta) {
      page.lines.push({ x: M, y: y - 8.4, size: 8.4, font: 1, text: enc(k.toUpperCase()), color: MUTED });
      const lines = wrap(v, 8.6, CONTENT_W - 170);
      let vy = y;
      for (const ln of lines) {
        page.lines.push({ x: M + 170, y: vy - 8.4, size: 8.6, font: 0, text: ln, color: INK });
        vy -= 11;
      }
      y = vy - 6;
    }
    y -= 6;
  }

  for (const block of doc.blocks) {
    switch (block.t) {
      case "h1": {
        ensure(40);
        space(6);
        for (const ln of wrap(block.text, 14.5, CONTENT_W)) {
          drawText(ln, { size: 14.5, font: 1, color: INK });
          y -= 18;
        }
        page.rects.push({ x: M, y: y + 4, w: CONTENT_W, h: 0.6, stroke: RULE });
        y -= 8;
        break;
      }
      case "h2": {
        ensure(34);
        space(12);
        drawText(enc(block.text).toUpperCase(), { size: 9.2, font: 1, color: AMBER });
        y -= 14;
        break;
      }
      case "h3": {
        ensure(24);
        space(6);
        drawText(block.text, { size: 9.4, font: 1, color: INK });
        y -= 13;
        break;
      }
      case "p": {
        ensure(20);
        paragraph(block.text, 9.4, 13.4, INK);
        y -= 6;
        break;
      }
      case "bullets": {
        for (const item of block.items) {
          const lines = wrap(item, 9.4, CONTENT_W - 14);
          ensure(lines.length * 13.4);
          if (lines.length) {
            page.lines.push({ x: M, y: y - 9.4, size: 9.4, font: 0, text: "-", color: AMBER });
            for (const ln of lines) {
              page.lines.push({ x: M + 12, y: y - 9.4, size: 9.4, font: 0, text: ln, color: INK });
              y -= 13.4;
            }
          }
        }
        y -= 4;
        break;
      }
      case "kv": {
        for (const [k, v] of block.rows) {
          const lines = wrap(v, 9.2, CONTENT_W - 170);
          ensure(Math.max(14, lines.length * 12.6));
          page.lines.push({ x: M, y: y - 9.2, size: 9.2, font: 1, text: enc(k), color: INK });
          lines.forEach((ln, i) => {
            page.lines.push({ x: M + 170, y: y - 9.2 - i * 12.6, size: 9.2, font: 0, text: ln, color: INK });
          });
          y -= Math.max(14, lines.length * 12.6);
        }
        y -= 4;
        break;
      }
      case "table":
        drawTable(block);
        break;
      case "pre": {
        space(6);
        for (const line of block.lines) {
          ensure(16);
          drawText(enc(line), { size: 7.2, font: 3, color: INK });
          y -= 10.2;
        }
        y -= 6;
        break;
      }
      case "note": {
        ensure(24);
        page.rects.push({ x: M, y: y + 2, w: CONTENT_W, h: 0.5, stroke: RULE });
        y -= 8;
        paragraph(block.text, 8.2, 11.6, MUTED);
        y -= 6;
        break;
      }
      case "spacer":
        space(block.h);
        break;
    }
  }

  // ---- headers & footers ----
  const total = pages.length;
  pages.forEach((p, i) => {
    if (i > 0) {
      p.lines.push({ x: M, y: PAGE_H - M + 6, size: 7.6, font: 0, text: enc(doc.title), color: MUTED });
      p.rects.push({ x: M, y: PAGE_H - M, w: CONTENT_W, h: 0.5, stroke: RULE });
    }
    p.rects.push({ x: M, y: M + 14, w: CONTENT_W, h: 0.5, stroke: RULE });
    p.lines.push({
      x: M,
      y: M + 2,
      size: 7.2,
      font: 0,
      text: "UNIFIN demo environment - fictional sample data. Not investment, legal or audit advice.",
      color: MUTED,
    });
    const label = `Page ${i + 1} of ${total}`;
    p.lines.push({ x: PAGE_W - M - textWidth(label, 7.4), y: M + 2, size: 7.4, font: 1, text: label, color: MUTED });
  });

  return serialise(doc, pages);
}

function contentStream(p: Page): string {
  const out: string[] = [];
  for (const r of p.rects) {
    out.push("q");
    if (r.fill) out.push(`${hex(r.fill)} rg`);
    if (r.stroke) out.push(`${hex(r.stroke)} RG 0.6 w`);
    out.push(`${r.x.toFixed(2)} ${r.y.toFixed(2)} ${r.w.toFixed(2)} ${r.h.toFixed(2)} re`);
    out.push(r.fill && r.stroke ? "B" : r.fill ? "f" : "S");
    out.push("Q");
  }
  for (const l of p.lines) {
    out.push(`BT /F${l.font + 1} ${l.size.toFixed(2)} Tf ${hex(l.color)} rg 1 0 0 1 ${l.x.toFixed(2)} ${l.y.toFixed(2)} Tm (${l.text}) Tj ET`);
  }
  return out.join("\n");
}

function serialise(doc: PdfDoc, pages: Page[]): Uint8Array {
  const objects: string[] = [];
  const add = (body: string) => {
    objects.push(body);
    return objects.length;
  };

  const catalogIdx = add(""); // 1
  const pagesIdx = add(""); // 2
  const fonts = [
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"),
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"),
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>"),
    add("<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>"),
  ];

  const pageRefs: number[] = [];
  for (const p of pages) {
    const stream = contentStream(p);
    const contentIdx = add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageIdx = add(
      `<< /Type /Page /Parent ${pagesIdx} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 ${fonts[0]} 0 R /F2 ${fonts[1]} 0 R /F3 ${fonts[2]} 0 R /F4 ${fonts[3]} 0 R >> >> ` +
        `/Contents ${contentIdx} 0 R >>`,
    );
    pageRefs.push(pageIdx);
  }

  objects[catalogIdx - 1] = `<< /Type /Catalog /Pages ${pagesIdx} 0 R >>`;
  objects[pagesIdx - 1] = `<< /Type /Pages /Count ${pageRefs.length} /Kids [${pageRefs.map((r) => `${r} 0 R`).join(" ")}] >>`;
  const infoIdx = add(
    `<< /Title (${enc(doc.title)}) /Producer (UNIFIN demo generator) /Creator (UNIFIN) >>`,
  );

  let pdf = "%PDF-1.4\n%\xE2\xE3\xCF\xD3\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogIdx} 0 R /Info ${infoIdx} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}

/** Build the standard demo report from an analysis result. */
export function reportPdf(opts: {
  productName: string;
  title: string;
  date: string;
  inputSummary: [string, string][];
  agentSummary: [string, string][];
  executiveSummary: string[];
  metrics: [string, string][];
  findings: { title: string; body: string; severity: string }[];
  tables: { title?: string; head: string[]; rows: (string | number)[][]; align?: Align[] }[];
  assumptions: string[];
  sources: string[];
  conclusion: string;
  notes?: string[];
}): Uint8Array {
  const blocks: Block[] = [];
  blocks.push({ t: "h2", text: "Executive summary" });
  for (const p of opts.executiveSummary) blocks.push({ t: "p", text: p });

  blocks.push({ t: "h2", text: "Input data" });
  blocks.push({ t: "kv", rows: opts.inputSummary });

  blocks.push({ t: "h2", text: "Agent execution summary" });
  blocks.push({ t: "kv", rows: opts.agentSummary });

  blocks.push({ t: "h2", text: "Key results" });
  blocks.push({ t: "kv", rows: opts.metrics });

  if (opts.tables.length) {
    blocks.push({ t: "h2", text: "Detailed analysis" });
    for (const tb of opts.tables) {
      if (tb.title) blocks.push({ t: "h3", text: tb.title });
      blocks.push({ t: "table", head: tb.head, rows: tb.rows, align: tb.align });
    }
  }

  if (opts.findings.length) {
    blocks.push({ t: "h2", text: "Findings and observations" });
    for (const f of opts.findings) {
      blocks.push({ t: "h3", text: `${f.severity} - ${f.title}` });
      blocks.push({ t: "p", text: f.body });
    }
  }

  blocks.push({ t: "h2", text: "Assumptions and limitations" });
  for (const a of opts.assumptions) blocks.push({ t: "p", text: a });

  blocks.push({ t: "h2", text: "Source references" });
  blocks.push({ t: "bullets", items: opts.sources });

  if (opts.notes?.length) {
    blocks.push({ t: "h2", text: "Processing notes" });
    blocks.push({ t: "bullets", items: opts.notes });
  }

  blocks.push({ t: "h2", text: "Conclusion" });
  blocks.push({ t: "p", text: opts.conclusion });
  blocks.push({
    t: "note",
    text: "Generated in the UNIFIN demo environment from the documents uploaded in this browser session. All entities and figures are fictional. Calculations are illustrative and must not be relied upon for investment, legal, audit or transaction decisions.",
  });

  return createPdf({
    title: opts.title,
    subtitle: `${opts.productName} - demo report`,
    meta: [
      ["Generated", opts.date],
      ["Environment", "Demo - sample data, client-side processing"],
      ["Product", opts.productName],
    ],
    blocks,
  });
}
