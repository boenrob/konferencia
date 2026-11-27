// Végponttól végpontig füstteszt: node e2e/smoke.mjs [baseUrl]
// Követelmény: futó szerver seedelt adatbázissal, Chrome (CHROME_PATH).
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";

const BASE = process.argv[2] || "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR || "/tmp/shots";
const SLUG = process.env.SLUG || `digitalis-jovo-${new Date().getFullYear() + 1}`;
const stamp = Date.now();
const newEmail = `teszt${stamp}@example.com`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const step = (m) => console.log("✓", m);
const fail = (m) => { console.error("✗", m); process.exitCode = 1; };
const expectText = async (page, text, label) => ((await page.getByText(text, { exact: false }).count()) > 0 ? step(label) : fail(`${label} – nem található: ${text}`));

async function newPage(viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport, locale: "hu-HU" });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.accept());
  return page;
}
async function login(page, email, password) {
  await page.goto(`${BASE}/belepes`);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await Promise.all([page.waitForURL(/fiokom/), page.click("button[type=submit]")]);
}

// 1) Új felhasználó: jelentkezés egybekötve regisztrációval
const p1 = await newPage();
await p1.goto(`${BASE}/`);
await p1.screenshot({ path: `${SHOTS}/01-fooldal.png`, fullPage: true });
await p1.goto(`${BASE}/konferenciak/${SLUG}`);
await p1.screenshot({ path: `${SHOTS}/02-konferencia.png`, fullPage: true });
await p1.goto(`${BASE}/konferenciak/${SLUG}/jelentkezes`);
await p1.fill("#email", newEmail);
await p1.fill("#password", "Teszt12345!");
await p1.fill("#name", "Teszt Elek");
await p1.fill("#organization", "Teszt Kft.");
await p1.fill("#phone", "+36 30 555 6666");
await p1.fill("#viber", "+36 30 555 6666");
await p1.fill("#linkedinUrl", "linkedin.com/in/teszt-elek");
await p1.check("input[name=showViber]");
await p1.check("input[name=acceptTerms]");
await p1.screenshot({ path: `${SHOTS}/03-jelentkezes.png`, fullPage: true });
await Promise.all([p1.waitForURL(/jelentkezve=1/), p1.click("button[type=submit]")]);
await expectText(p1, "Sikeres jelentkezés", "Jelentkezés + regisztráció egy lépésben");

// 2) Résztvevők listája, láthatóság
await p1.goto(`${BASE}/konferenciak/${SLUG}/resztvevok`);
await expectText(p1, "Kiss Anna", "Résztvevőlista látható");
await expectText(p1, "WhatsApp: +36301112222", "Engedélyezett WhatsApp látszik");
(await p1.getByText("bence@example.com").count()) === 0 ? step("Nem engedélyezett e-mail rejtve") : fail("Rejtett e-mail látszik");
(await p1.locator('a[href="https://www.linkedin.com/in/minta-anna"]').count()) > 0 ? step("LinkedIn link látszik a listában") : fail("LinkedIn link hiányzik");
await p1.screenshot({ path: `${SHOTS}/04-resztvevok.png`, fullPage: true });

// 2b) Térkép és navigáció
await p1.goto(`${BASE}/konferenciak/${SLUG}`);
(await p1.locator('iframe[src*="maps.google.com"]').count()) > 0 ? step("Térkép beágyazva") : fail("Nincs térkép");
const gm = await p1.locator('a[href^="https://www.google.com/maps/dir/"]').first().getAttribute("href");
const wz = await p1.locator('a[href^="https://waze.com/ul"]').first().getAttribute("href");
gm && wz ? step(`Navigációs linkek: ${gm} | ${wz}`) : fail("Navigációs link hiányzik");
await p1.locator("#helyszin").screenshot({ path: `${SHOTS}/12-terkep.png` }).catch(() => {});

// 2c) Profilkép feltöltése
await p1.goto(`${BASE}/fiokom`);
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
writeFileSync("/tmp/avatar.png", png);
await p1.setInputFiles("input[name=avatar]", "/tmp/avatar.png");
await p1.click("button:has-text('Kép feltöltése')");
await p1.waitForTimeout(1500);
await expectText(p1, "Profilkép frissítve", "Profilkép feltöltve");
const av = await p1.locator('img[src^="/api/files/avatar/"]').first().getAttribute("src");
const avRes = av ? await p1.request.get(`${BASE}${av}`) : null;
avRes?.status() === 200 ? step("Profilkép megjelenik") : fail("Profilkép nem tölthető be");

// 3) Üzenet küldése
await p1.goto(`${BASE}/konferenciak/${SLUG}/resztvevok`);
await p1.locator("main a[href*=\"/uzenetek/\"]").first().click();
await p1.waitForURL(/uzenetek\//);
await p1.fill("textarea[name=body]", "Szia! Találkozunk a kávészünetben?");
await p1.click("button[type=submit]");
await p1.waitForTimeout(1200);
await expectText(p1, "Találkozunk a kávészünetben", "Üzenet elküldve");
await p1.screenshot({ path: `${SHOTS}/05-uzenet.png`, fullPage: true });

// 4) Fórumtéma indítása csatolmánnyal (jóváhagyásra vár)
await p1.goto(`${BASE}/konferenciak/${SLUG}/forum/uj`);
await p1.fill("#title", `Közös vacsora ${stamp}`);
await p1.fill("#body", "Ki tart velünk az első nap este?");
writeFileSync("/tmp/csatolmany.txt", "privát anyag");
await p1.setInputFiles("input[name=files]", "/tmp/csatolmany.txt");
await Promise.all([p1.waitForURL(/forum\/c/), p1.click("button[type=submit]")]);
await expectText(p1, "Jóváhagyásra vár", "Fórumtéma jóváhagyásra vár");
const topicUrl = p1.url();
await expectText(p1, "Digitális Jövő", "Fórumtémánál látszik a konferencia neve");
await p1.goto(`${BASE}/forumok`);
await expectText(p1, "Fórum megnyitása", "Összesítő Fórumok oldal");
await p1.screenshot({ path: `${SHOTS}/13-forumok.png`, fullPage: true });

// 5) Admin: téma jóváhagyása, import, anyag feltöltés
const pa = await newPage();
await login(pa, "admin@example.com", process.env.ADMIN_PASSWORD || "Admin12345!");
await pa.goto(topicUrl);
await pa.click("button:has-text('Jóváhagyás')");
await pa.waitForTimeout(1000);
await pa.reload();
(await pa.getByText("Jóváhagyásra vár").count()) === 0 ? step("Admin jóváhagyta a témát") : fail("Jóváhagyás sikertelen");

await pa.goto(`${BASE}/admin`);
await pa.screenshot({ path: `${SHOTS}/06-admin.png`, fullPage: true });
await pa.locator("a", { hasText: "Digitális Jövő" }).first().click();
await pa.waitForURL(/admin\/konferenciak\/c/);
const confAdminUrl = pa.url().split("?")[0];
await pa.goto(`${confAdminUrl}/resztvevok`);
writeFileSync("/tmp/import.csv", `Név;Email;Telefon;Szervezet\nImport Ilona;ilona${stamp}@example.com;+36201234567;Import Bt.\nRossz Sor;nem-email;;\n`);
await pa.setInputFiles("input[name=file]", "/tmp/import.csv");
await pa.click("button:has-text('Importálás')");
await pa.waitForTimeout(2000);
await expectText(pa, "1 új jelentkezés", "CSV import (1 jó, 1 hibás sor)");
await pa.screenshot({ path: `${SHOTS}/07-admin-resztvevok.png`, fullPage: true });

await pa.goto(`${confAdminUrl}/program`);
await pa.screenshot({ path: `${SHOTS}/08-admin-program.png`, fullPage: true });
const talkLink = pa.locator("a", { hasText: "Anyagok" }).nth(1);
await talkLink.click();
await pa.waitForURL(/eloadasok/);
writeFileSync("/tmp/prezentacio.pdf", "%PDF-1.4 minta");
await pa.fill("#title", "Prezentáció");
await pa.setInputFiles("input[name=file]", "/tmp/prezentacio.pdf");
await pa.click("button:has-text('Anyag hozzáadása')");
await pa.waitForTimeout(1500);
await pa.reload();
await expectText(pa, "prezentacio.pdf", "Előadásanyag feltöltve");
const talkUrl = pa.url();

// 6) Résztvevő letölti az anyagot; kívülálló nem
await p1.goto(talkUrl);
const href = await p1.locator("a:has-text('Letöltés')").first().getAttribute("href");
const ok = await p1.request.get(`${BASE}${href}`);
ok.status() === 200 ? step("Résztvevő letöltheti az anyagot") : fail(`Letöltés: ${ok.status()}`);
const anon = await newPage();
const denied = await anon.request.get(`${BASE}${href}`);
denied.status() === 403 ? step("Kívülálló nem töltheti le (403)") : fail(`Anonim letöltés: ${denied.status()}`);
await p1.screenshot({ path: `${SHOTS}/09-eloadas.png`, fullPage: true });

// 7) Lemondás
await p1.goto(`${BASE}/fiokom`);
await p1.screenshot({ path: `${SHOTS}/10-fiokom.png`, fullPage: true });
await p1.click("button:has-text('Jelentkezés lemondása')");
await p1.waitForTimeout(1500);
await p1.reload();
await expectText(p1, "Lemondott jelentkezések", "Jelentkezés lemondva");
await p1.goto(`${BASE}/konferenciak/${SLUG}/forum`);
p1.url().includes("zart=1") ? step("Lemondás után a zárt felület nem érhető el") : fail("Zárt felület elérhető maradt");

// 8) Mobil nézet
const pm = await newPage({ width: 390, height: 844 });
await pm.goto(`${BASE}/konferenciak/${SLUG}`);
await pm.screenshot({ path: `${SHOTS}/11-mobil.png`, fullPage: true });
step("Mobil képernyőkép");

await browser.close();
console.log(process.exitCode ? "\nVoltak hibák." : "\nMinden lépés sikeres.");
