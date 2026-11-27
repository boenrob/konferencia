// Egyparancsos helyi futtatás beépített PostgreSQL-lel (Docker és külön adatbázis nélkül).
//   npm run local          -> fejlesztői mód (http://localhost:3000)
//   npm run local -- --prod -> gyorsabb, éles build
import { existsSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";

const root = path.resolve(import.meta.dirname, "..");
const PORT = Number(process.env.LOCAL_PG_PORT || 54329);
const DB_URL = `postgresql://postgres:postgres@127.0.0.1:${PORT}/konferencia`;
const prod = process.argv.includes("--prod");

// .env létrehozása az első indításkor
const envPath = path.join(root, ".env");
if (!existsSync(envPath)) {
  copyFileSync(path.join(root, ".env.example"), envPath);
  console.log("✓ .env létrehozva a .env.example alapján");
}
let env = readFileSync(envPath, "utf8");
if (!env.includes(`127.0.0.1:${PORT}`)) {
  env = env.replace(/^DATABASE_URL=.*$/m, `DATABASE_URL="${DB_URL}"`);
  writeFileSync(envPath, env);
}

const dataDir = path.join(root, ".data", "postgres");
const pg = new EmbeddedPostgres({ databaseDir: dataDir, user: "postgres", password: "postgres", port: PORT, persistent: true, onLog: () => {} });

if (!existsSync(path.join(dataDir, "PG_VERSION"))) {
  console.log("… adatbázis inicializálása (csak az első indításkor)");
  await pg.initialise();
}
await pg.start();
console.log(`✓ PostgreSQL fut (port ${PORT})`);
try {
  await pg.createDatabase("konferencia");
} catch {
  /* már létezik */
}

const run = (cmd, args) =>
  new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd: root, stdio: "inherit", env: { ...process.env, DATABASE_URL: DB_URL }, shell: process.platform === "win32" });
    p.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} ${args.join(" ")} hibával állt le (${code})`))));
  });

let child;
const stop = async () => {
  child?.kill("SIGINT");
  await pg.stop().catch(() => {});
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

try {
  await run("npx", ["prisma", "migrate", "deploy"]);
  await run("npx", ["tsx", "prisma/seed.ts"]);
  if (prod) await run("npx", ["next", "build"]);
  console.log("\n▶ Az oldal indul: http://localhost:${process.env.PORT || 3000}  (leállítás: Ctrl+C)\n");
  child = spawn("npx", ["next", prod ? "start" : "dev", "-p", process.env.PORT || "3000"], { cwd: root, stdio: "inherit", env: { ...process.env, DATABASE_URL: DB_URL } });
  child.on("exit", stop);
} catch (e) {
  console.error("✗", e.message);
  await pg.stop().catch(() => {});
  process.exit(1);
}
