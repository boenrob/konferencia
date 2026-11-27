import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import { parseCsv, parseXlsx } from "@/lib/import-parse";

describe("résztvevő import", () => {
  it("magyar fejlécekkel, pontosvesszővel", () => {
    const r = parseCsv("﻿Név;E-mail;Telefon;Szervezet\nKiss Anna;Anna@Example.com;+36301234567;Példa Kft.\n");
    expect(r.errors).toEqual([]);
    expect(r.rows).toEqual([{ email: "anna@example.com", name: "Kiss Anna", phone: "+36301234567", organization: "Példa Kft.", whatsapp: undefined, viber: undefined, jobTitle: undefined }]);
  });

  it("angol fejléc, vessző, vezeték- és keresztnév külön", () => {
    const r = parseCsv("Email,Last name,First name,Viber\nb@x.hu,Nagy,Béla,+3620\n");
    expect(r.rows[0]).toMatchObject({ email: "b@x.hu", name: "Nagy Béla", viber: "+3620" });
  });

  it("hibás és ismétlődő sorokat kihagy, üres sort figyelmen kívül hagy", () => {
    const r = parseCsv("Email;Név\nrossz;A\na@x.hu;A\nA@x.hu;B\n;\n");
    expect(r.rows).toHaveLength(1);
    expect(r.errors).toHaveLength(2);
  });

  it("e-mail oszlop nélkül hibát ad", () => {
    expect(parseCsv("Név\nValaki\n").errors[0]).toMatch(/e-mail/i);
  });

  it("xlsx fájlt is beolvas", async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Lap1");
    ws.addRow(["Név", "Email", "WhatsApp"]);
    ws.addRow(["Tóth Gábor", "gabor@x.hu", "+36301112222"]);
    const buf = await wb.xlsx.writeBuffer();
    const r = await parseXlsx(buf as ArrayBuffer);
    expect(r.rows[0]).toMatchObject({ name: "Tóth Gábor", email: "gabor@x.hu", whatsapp: "+36301112222" });
  });
});
