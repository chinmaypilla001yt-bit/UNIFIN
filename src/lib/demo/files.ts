import { DemoInputError, type LoadedFile } from "./models";
import { extractPdfText } from "./pdfread";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 6;
export const ACCEPTED = ".pdf,.csv,.txt";

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/\r\n?/g, "\n");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function toCsv(rows: (string | number)[][]): string {
  return rows
    .map((r) =>
      r
        .map((c) => {
          const s = String(c ?? "");
          return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        })
        .join(","),
    )
    .join("\n");
}

export function bytesToLatin1(bytes: Uint8Array): string {
  let out = "";
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return out;
}

export function downloadBlob(filename: string, data: Uint8Array | string, mime: string) {
  const blob =
    typeof data === "string"
      ? new Blob([data], { type: `${mime};charset=utf-8` })
      : new Blob([data as unknown as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Validate and read a file chosen by the user. Throws DemoInputError with an
 *  explanation when the file cannot be processed. */
export async function readUserFile(file: File): Promise<LoadedFile> {
  const name = file.name || "unnamed file";
  const lower = name.toLowerCase();
  const kind: LoadedFile["kind"] | null = lower.endsWith(".pdf")
    ? "pdf"
    : lower.endsWith(".csv")
      ? "csv"
      : lower.endsWith(".txt")
        ? "text"
        : null;

  if (!kind) {
    throw new DemoInputError(
      `${name} is not a supported file. Upload a PDF, CSV or TXT file — the sample documents are PDFs and CSVs.`,
    );
  }
  if (file.size === 0) {
    throw new DemoInputError(`${name} is empty, so there is nothing to analyse.`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new DemoInputError(
      `${name} is ${(file.size / 1024 / 1024).toFixed(1)} MB. This demo accepts files up to 10 MB.`,
    );
  }

  const buffer = new Uint8Array(await file.arrayBuffer());
  let text = "";
  if (kind === "pdf") {
    try {
      text = await extractPdfText(buffer);
    } catch {
      throw new DemoInputError(
        `The text layer of ${name} could not be read. Scanned PDFs (image-only) are not supported by this demo because no OCR engine is included — upload the sample PDFs, or a text-based PDF/CSV instead.`,
      );
    }
    if (text.replace(/\s+/g, "").length < 40) {
      throw new DemoInputError(
        `${name} contains almost no extractable text. It is probably a scanned document; this demo does not run OCR.`,
      );
    }
  } else {
    text = new TextDecoder("utf-8").decode(buffer);
  }

  return {
    id: `${name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    size: file.size,
    kind,
    text,
  };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}
