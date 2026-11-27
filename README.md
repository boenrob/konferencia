# Konferencia platform

Konferenciák kezelésére szolgáló webalkalmazás: konferencia-profiloldalak, jelentkezés regisztrációval, program és előadók, előadásanyagok, résztvevői zárt felület (résztvevőlista, privát üzenetek, moderált fórum privát fájlmegosztással), résztvevő-import és admin felület.

**Technológia:** Next.js 15 (App Router, Server Actions) · TypeScript · PostgreSQL · Prisma · Tailwind CSS 4 · Docker

## Funkciók

| Terület | Mit tud |
|---|---|
| Konferenciák | Több konferencia, profiloldal (leírás, helyszín, időpont, borítókép, férőhely, határidő, díj), piszkozat/közzétett/archivált állapot, keresés, korábbi események |
| Jelentkezés | Egy lépésben regisztráció + jelentkezés; meglévő fiókkal belépés + jelentkezés; a fiók más konferenciákra is használható; lemondás és újrajelentkezés a Fiókom oldalon; visszaigazoló e-mailek |
| Láthatóság | Jelentkezéskor konferenciánként beállítható, mit látnak a többi résztvevők: listában megjelenés, e-mail, telefon, WhatsApp, Viber (később módosítható) |
| Program | Programpontok (előadás, nyitóelőadás, workshop, kerekasztal, szünet), időpont, terem, szekció, több előadó; napokra bontott nézet |
| Anyagok | Előadásonként fájl (prezentáció, PDF, videó), YouTube/Vimeo videó beágyazva, link vagy szöveg – utólag is; nyilvános vagy csak résztvevőknek; az előadó saját fiókkal maga is feltöltheti |
| Résztvevői felület | Csak jelentkezetteknek és szervezőknek: résztvevőlista, privát üzenetek (e-mail értesítéssel), fórum |
| Fórum | Résztvevők témát indíthatnak, a szervező jóváhagyja (e-mail értesítés); szervező témája azonnal megjelenik; kiemelés, lezárás, törlés; privát csatolmányok |
| Import | CSV vagy Excel (.xlsx), magyar/angol fejlécek felismerése, hibás/ismétlődő sorok jelzése, meghívó e-mail a fiók aktiválásához; CSV export |
| Szerepkörök | Főadmin (minden), konferenciánkénti szervezők (az adott konferencia kezelése), résztvevők |

## Legegyszerűbb indítás a saját gépen (Mac / Windows / Linux)

Csak a **Node.js** kell (20-as vagy újabb, letölthető: https://nodejs.org – az „LTS” változat). Külön adatbázist nem kell telepíteni: a program beépített PostgreSQL-t indít a projekt `.data` mappájában.

```bash
cd /Users/langrobert/konf      # a projekt mappája
npm install                    # csak az első alkalommal (pár perc)
npm run local                  # indítás, majd böngészőben: http://localhost:3000
```

Leállítás: `Ctrl+C` a terminálban. Az adatok megmaradnak a következő indításig.
Gyorsabb, „éles” módú futtatás: `npm run local -- --prod`.

## Gyors indítás (Docker)

```bash
cp .env.example .env        # szerkeszd: APP_URL, SMTP, SEED_ADMIN_* …
docker compose up -d --build
```

Az oldal a http://localhost:3000 címen érhető el. Az első induláskor létrejön az admin felhasználó (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`) és egy mintakonferencia (kikapcsolható: `SEED_DEMO=false`). **Éles használat előtt változtasd meg az admin jelszavát.**

## Fejlesztői futtatás

```bash
npm install
cp .env.example .env            # DATABASE_URL egy futó PostgreSQL-re
npx prisma migrate dev          # adatbázis séma
npm run db:seed                 # admin + mintaadatok
npm run dev                     # http://localhost:3000
```

Mintabelépések: `admin@example.com` / `Admin12345!`, résztvevő: `anna@example.com` / `Resztvevo123!`.

Ha nincs SMTP beállítva, a kimenő e-mailek (megerősítés, meghívó, jelszó-visszaállítás) a szerver konzoljára íródnak ki – így fejlesztéskor a linkek onnan kimásolhatók.

## Tesztek

```bash
npm test                        # egységtesztek (import, időzóna, segédfüggvények)
npm run test:e2e                # végponttól végpontig teszt futó, seedelt szerveren (Chrome kell, CHROME_PATH)
```

## Beállítások (.env)

| Változó | Leírás |
|---|---|
| `DATABASE_URL` | PostgreSQL kapcsolat |
| `APP_URL`, `APP_NAME` | Nyilvános cím (e-mail linkekhez) és az oldal neve |
| `APP_TIMEZONE` | Időzóna a programhoz (alapértelmezés: `Europe/Budapest`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_SECURE`, `MAIL_FROM` | E-mail küldés bármilyen SMTP szolgáltatóval (Brevo, Gmail, Mailgun, saját szerver) |
| `STORAGE_DRIVER` | `local` (`LOCAL_UPLOAD_DIR` mappa) vagy `s3` |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | S3-kompatibilis tárhely (AWS S3, Cloudflare R2, MinIO) |
| `MAX_UPLOAD_MB` | Max. feltöltési méret (alapértelmezés 100 MB) |

## Felépítés

```
prisma/schema.prisma        adatmodell (bővítéskor itt kezdj, majd `npx prisma migrate dev`)
src/app/                    oldalak (URL = mappa), Server Action-ök az oldalak mellett
  (auth)/                   belépés, regisztráció, jelszó, meghívó
  konferenciak/[slug]/      konferencia profil, program, előadók, jelentkezés, résztvevői felület
  fiokom/                   saját adatok, jelentkezések, lemondás, láthatóság
  admin/                    admin és szervezői felület
  api/files/…               jogosultság-ellenőrzött fájlletöltés
src/services/               üzleti logika (jelentkezés, közösség, anyagok)
src/lib/                    infrastruktúra: auth, jogosultság, e-mail, tárhely, import, formázás
src/components/             újrafelhasználható UI elemek
```

Bővítési pontok:
- **Online fizetés:** a `Conference.priceAmount` és a `Registration.paymentStatus` mező már létezik; a `services/registration.ts` `registerUser` függvénye a helye a fizetési folyamat indításának.
- **Új nyelv:** a felületi címkék egy része a `src/lib/labels.ts`-ben van; a teljes többnyelvűsítéshez ide érdemes kiszervezni a szövegeket.
- **Valós idejű csevegés:** az üzenetek a `Message` táblában vannak; a beszélgetés oldal jelenleg 15 másodpercenként frissül, ez websocketre cserélhető.
- **Tárhely:** új tárolási mód a `src/lib/storage.ts` `StorageDriver` interfészével adható hozzá.
