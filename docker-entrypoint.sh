#!/bin/sh
set -e
echo "Adatbázis migrációk futtatása..."
npx prisma migrate deploy
echo "Kezdeti adatok (admin, mintakonferencia)..."
npx tsx prisma/seed.ts || echo "Seed kihagyva"
exec node server.js
