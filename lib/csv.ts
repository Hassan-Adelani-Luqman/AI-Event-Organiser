type Cell = string | number | null | undefined;

/**
 * One CSV cell. Values a spreadsheet would run as a formula (starting with
 * = + - @ or a tab/return) are prefixed with ', and values with commas,
 * quotes or line breaks are quoted.
 */
function escapeCell(value: Cell): string {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[",\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function toCsv(rows: Cell[][]): string {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

/** Save CSV text as a file (with a BOM so Excel reads it as UTF-8). */
export function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
