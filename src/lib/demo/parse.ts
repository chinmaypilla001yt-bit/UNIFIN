import { parseCsv } from "./files";
import { num, splitCells, type LoadedFile } from "./models";

export const textLines = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export const hasPhrase = (text: string, phrase: string) => text.toLowerCase().includes(phrase.toLowerCase());

/** Value that follows a label at the start of a line (tolerates PDF spacing). */
export function valueAfter(text: string, label: string): string | null {
  const target = label.toLowerCase();
  for (const line of textLines(text)) {
    const idx = line.toLowerCase().indexOf(target);
    if (idx >= 0 && idx <= 3) {
      const rest = line.slice(idx + label.length).replace(/^[\s:]+/, "").trim();
      if (rest) return rest;
    }
  }
  return null;
}

/** Cells of the first row whose first cell equals the label. */
export function rowCells(text: string, label: string): string[] | null {
  const target = label.toLowerCase();
  for (const line of textLines(text)) {
    const cells = splitCells(line);
    if (cells.length && cells[0].toLowerCase() === target) return cells;
  }
  return null;
}

/** Numeric cells of a labelled row, in column order. */
export function rowNumbers(text: string, label: string): number[] | null {
  const cells = rowCells(text, label);
  if (!cells || cells.length < 2) return null;
  const values = cells.slice(1).map(num).filter((v) => Number.isFinite(v));
  return values.length ? values : null;
}

export function firstMatch(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  return m ? m[1] ?? m[0] : null;
}

export function csvRows(file: LoadedFile): string[][] {
  return parseCsv(file.text).map((r) => r.map((c) => c.trim()));
}

export function findFile(files: LoadedFile[], test: (f: LoadedFile) => boolean): LoadedFile | undefined {
  return files.find(test);
}

export function detect(files: LoadedFile[], phrase: string): LoadedFile | undefined {
  return files.find((f) => f.kind !== "csv" && hasPhrase(f.text, phrase));
}

export function detectCsv(files: LoadedFile[], headerToken: string): LoadedFile | undefined {
  return files.find((f) => f.kind === "csv" && hasPhrase(f.text.slice(0, 400), headerToken));
}

export function findDoc(files: LoadedFile[], phrase: string, headerToken?: string): LoadedFile | undefined {
  return detect(files, phrase) ?? (headerToken ? detectCsv(files, headerToken) : undefined);
}

/** Locate a table by its header row and return following rows whose first cell
 *  is not another header. Used for extracted PDF tables. */
export function tableRows(text: string, firstHeader: string, maxRows = 400): string[][] {
  const lines = textLines(text);
  const rows: string[][] = [];
  let started = false;
  for (const line of lines) {
    const cells = splitCells(line);
    if (!started) {
      if (cells[0]?.toLowerCase().startsWith(firstHeader.toLowerCase())) started = true;
      continue;
    }
    if (!cells.length) continue;
    if (/^(note|page \d+)/i.test(cells[0])) break;
    if (cells.length < 2) continue;
    rows.push(cells);
    if (rows.length >= maxRows) break;
  }
  return rows;
}
