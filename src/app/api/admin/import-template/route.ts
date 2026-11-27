export function GET() {
  const csv = "Név;Email;Telefon;WhatsApp;Viber;Szervezet;Beosztás\nMinta Anna;anna@example.com;+36301234567;+36301234567;;Példa Kft.;Ügyvezető\n";
  return new Response("﻿" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="resztvevo-import-minta.csv"' } });
}
