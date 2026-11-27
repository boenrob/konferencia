export function GET() {
  const csv = "Név;Email;Telefon;WhatsApp;Viber;LinkedIn;Facebook;Szervezet;Beosztás\nMinta Anna;anna@example.com;+36301234567;+36301234567;;linkedin.com/in/mintaanna;;Példa Kft.;Ügyvezető\n";
  return new Response("﻿" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="resztvevo-import-minta.csv"' } });
}
