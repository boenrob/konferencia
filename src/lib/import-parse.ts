import Papa from "papaparse";
import ExcelJS from "exceljs";

export type ImportRow = {
  email: string;
  name: string;
  phone?: string;
  whatsapp?: string;
  viber?: string;
  linkedinUrl?: string;
  facebookUrl?: string;
  organization?: string;
  jobTitle?: string;
};

const HEADER_ALIASES: Record<keyof ImportRow, string[]> = {
  email: ["email", "e-mail", "e-mail cím", "email cím", "emailcím", "mail"],
  name: ["név", "nev", "name", "teljes név", "full name"],
  phone: ["telefon", "telefonszám", "phone", "tel", "mobil"],
  whatsapp: ["whatsapp", "whats app"],
  viber: ["viber"],
  linkedinUrl: ["linkedin", "linkedin profil", "linkedin url"],
  facebookUrl: ["facebook", "facebook profil", "facebook url"],
  organization: ["szervezet", "cég", "ceg", "organization", "company", "intézmény"],
  jobTitle: ["beosztás", "beosztas", "pozíció", "title", "job title", "position"],
};

function normalizeHeader(h: string) {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

function mapHeaders(headers: string[]): Partial<Record<keyof ImportRow, number>> {
  const map: Partial<Record<keyof ImportRow, number>> = {};
  headers.forEach((raw, idx) => {
    const h = normalizeHeader(raw);
    for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [keyof ImportRow, string[]][]) {
      if (map[field] === undefined && aliases.includes(h)) map[field] = idx;
    }
  });
  // Vezetéknév + keresztnév külön oszlopban
  return map;
}

function normalizeSocial(v: string) {
  if (!v) return undefined;
  return /^https?:\/\//i.test(v) ? v : `https://${v}`;
}

export type ParseResult = { rows: ImportRow[]; errors: string[] };

export function rowsFromTable(table: string[][]): ParseResult {
  const errors: string[] = [];
  if (table.length === 0) return { rows: [], errors: ["A fájl üres."] };
  const headers = table[0].map((c) => String(c ?? ""));
  const map = mapHeaders(headers);
  const lower = headers.map(normalizeHeader);
  const lastIdx = lower.findIndex((h) => ["vezetéknév", "vezeteknev", "last name"].includes(h));
  const firstIdx = lower.findIndex((h) => ["keresztnév", "keresztnev", "first name", "utónév"].includes(h));
  if (map.email === undefined) return { rows: [], errors: ["Nem található e-mail oszlop (pl. „Email” fejléc)."] };

  const rows: ImportRow[] = [];
  const seen = new Set<string>();
  table.slice(1).forEach((cells, i) => {
    const get = (f: keyof ImportRow) => {
      const idx = map[f];
      return idx === undefined ? "" : String(cells[idx] ?? "").trim();
    };
    const email = get("email").toLowerCase();
    if (!email && cells.every((c) => !String(c ?? "").trim())) return; // üres sor
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push(`${i + 2}. sor: érvénytelen e-mail cím („${email}”).`);
      return;
    }
    if (seen.has(email)) {
      errors.push(`${i + 2}. sor: ismétlődő e-mail cím (${email}).`);
      return;
    }
    seen.add(email);
    let name = get("name");
    if (!name && (lastIdx >= 0 || firstIdx >= 0)) {
      name = [lastIdx >= 0 ? cells[lastIdx] : "", firstIdx >= 0 ? cells[firstIdx] : ""].map((s) => String(s ?? "").trim()).filter(Boolean).join(" ");
    }
    rows.push({
      email,
      name: name || email.split("@")[0],
      phone: get("phone") || undefined,
      whatsapp: get("whatsapp") || undefined,
      viber: get("viber") || undefined,
      linkedinUrl: normalizeSocial(get("linkedinUrl")),
      facebookUrl: normalizeSocial(get("facebookUrl")),
      organization: get("organization") || undefined,
      jobTitle: get("jobTitle") || undefined,
    });
  });
  return { rows, errors };
}

export function parseCsv(text: string): ParseResult {
  const res = Papa.parse<string[]>(text.replace(/^﻿/, ""), { skipEmptyLines: true, delimiter: "" });
  return rowsFromTable(res.data);
}

export async function parseXlsx(buffer: ArrayBuffer): Promise<ParseResult> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) return { rows: [], errors: ["A munkafüzet üres."] };
  const table: string[][] = [];
  ws.eachRow({ includeEmpty: false }, (row) => {
    const values: string[] = [];
    for (let c = 1; c <= ws.columnCount; c++) {
      const v = row.getCell(c).value as unknown;
      let s = "";
      if (v == null) s = "";
      else if (typeof v === "object" && v !== null && "text" in v) s = String((v as { text: unknown }).text);
      else if (typeof v === "object" && v !== null && "result" in v) s = String((v as { result: unknown }).result ?? "");
      else if (typeof v === "object" && v !== null && "richText" in v) s = (v as { richText: { text: string }[] }).richText.map((r) => r.text).join("");
      else s = String(v);
      values.push(s);
    }
    table.push(values);
  });
  return rowsFromTable(table);
}

export async function parseImportFile(file: File): Promise<ParseResult> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) return parseXlsx(await file.arrayBuffer());
  if (name.endsWith(".csv") || name.endsWith(".txt")) return parseCsv(await file.text());
  return { rows: [], errors: ["Csak .csv vagy .xlsx fájl tölthető fel."] };
}
