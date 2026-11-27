import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

function at(day: string, time: string) {
  // Budapest téli idő (UTC+1) – mintaadatnál elegendő
  return new Date(`${day}T${time}:00+01:00`);
}

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "Admin12345!";
  const admin = await db.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: { email, name: "Adminisztrátor", role: "ADMIN", passwordHash: await bcrypt.hash(password, 12), emailVerifiedAt: new Date() },
  });
  console.log(`Admin: ${email}`);

  if (process.env.SEED_DEMO === "false" || (await db.conference.count()) > 0) return;

  const year = new Date().getFullYear() + 1;
  const d1 = `${year}-03-12`, d2 = `${year}-03-13`;
  const conf = await db.conference.create({
    data: {
      slug: `digitalis-jovo-${year}`,
      title: `Digitális Jövő Konferencia ${year}`,
      subtitle: "Mesterséges intelligencia, adat és vezetés – gyakorlati tapasztalatok döntéshozóknak",
      description:
        "Kétnapos szakmai konferencia vállalati vezetőknek, IT- és üzleti szakembereknek.\n\nAz előadások a mesterséges intelligencia gyakorlati bevezetéséről, az adatvezérelt döntéshozatalról és a digitális átalakulás szervezeti kérdéseiről szólnak. A szekciók között networking szünetek és workshopok segítik a kapcsolódást.",
      location: "Budapest",
      venue: "Konferencia Központ",
      address: "Fő utca 1.",
      startDate: at(d1, "00:00"),
      endDate: at(d2, "23:59"),
      capacity: 300,
      status: "PUBLISHED",
      registrationOpen: true,
      organizers: { create: { userId: admin.id } },
    },
  });

  const speakers = await Promise.all(
    [
      { name: "Dr. Kovács Eszter", title: "Kutatásvezető", organization: "Adattudományi Intézet", bio: "Gépi tanulás és felelős MI alkalmazása a közszférában." },
      { name: "Nagy Péter", title: "CTO", organization: "TechNova Zrt.", bio: "Húsz év tapasztalat nagyvállalati rendszerek modernizálásában." },
      { name: "Szabó Judit", title: "HR igazgató", organization: "Humán Partner Kft.", bio: "Szervezetfejlesztés és digitális kompetenciák." },
      { name: "Tóth Gábor", title: "Alapító", organization: "DataBridge", bio: "Adatplatformok és analitika KKV-knak." },
    ].map((s, i) => db.speaker.create({ data: { ...s, conferenceId: conf.id, sortOrder: i } })),
  );

  const talks: { title: string; type?: "KEYNOTE" | "TALK" | "BREAK" | "WORKSHOP" | "PANEL"; s: string; e: string; day: string; room?: string; sp?: number[]; description?: string }[] = [
    { title: "Regisztráció és reggeli kávé", type: "BREAK", day: d1, s: "08:30", e: "09:15" },
    { title: "Nyitóelőadás: Az MI a vállalati döntéshozatalban", type: "KEYNOTE", day: d1, s: "09:15", e: "10:00", room: "Nagyterem", sp: [0], description: "Hol tart ma a mesterséges intelligencia, és mit jelent ez a vezetők számára?" },
    { title: "Legacy rendszerektől a felhőig", day: d1, s: "10:15", e: "11:00", room: "Nagyterem", sp: [1] },
    { title: "Kávészünet", type: "BREAK", day: d1, s: "11:00", e: "11:30" },
    { title: "Kerekasztal: Digitális kompetenciák a szervezetben", type: "PANEL", day: d1, s: "11:30", e: "12:30", room: "Nagyterem", sp: [0, 2, 3] },
    { title: "Ebéd", type: "BREAK", day: d1, s: "12:30", e: "13:30" },
    { title: "Workshop: Adatstratégia egy délután alatt", type: "WORKSHOP", day: d1, s: "13:30", e: "15:30", room: "B terem", sp: [3] },
    { title: "Változásmenedzsment a gyakorlatban", day: d2, s: "09:30", e: "10:15", room: "Nagyterem", sp: [2] },
    { title: "Zárszó és networking", day: d2, s: "10:30", e: "12:00", room: "Aula" },
  ];
  for (const t of talks) {
    await db.talk.create({
      data: {
        conferenceId: conf.id, title: t.title, type: t.type ?? "TALK", description: t.description, room: t.room,
        startsAt: at(t.day, t.s), endsAt: at(t.day, t.e),
        speakers: { create: (t.sp ?? []).map((i) => ({ speakerId: speakers[i].id })) },
      },
    });
  }

  const pw = await bcrypt.hash("Resztvevo123!", 12);
  const people = [
    { name: "Kiss Anna", email: "anna@example.com", organization: "Példa Kft.", jobTitle: "Ügyvezető", phone: "+36301112222", whatsapp: "+36301112222", linkedinUrl: "https://www.linkedin.com/in/minta-anna", showPhone: true, showWhatsapp: true, showEmail: true },
    { name: "Horváth Bence", email: "bence@example.com", organization: "Minta Bank", jobTitle: "IT vezető", viber: "+36203334444", showViber: true, showEmail: false },
  ];
  for (const p of people) {
    const { showPhone, showWhatsapp, showEmail, showViber, ...u } = p as typeof p & { showViber?: boolean; showPhone?: boolean; showWhatsapp?: boolean };
    const user = await db.user.create({ data: { ...u, passwordHash: pw, emailVerifiedAt: new Date() } });
    await db.registration.create({ data: { conferenceId: conf.id, userId: user.id, showEmail: !!showEmail, showPhone: !!showPhone, showWhatsapp: !!showWhatsapp, showViber: !!showViber } });
  }
  await db.forumTopic.create({
    data: { conferenceId: conf.id, authorId: admin.id, status: "APPROVED", pinned: true, title: "Üdvözlünk a résztvevői fórumon!", body: "Itt tehettek fel kérdéseket, oszthattok meg anyagokat és szervezhettek közös programokat. Az új témákat a szervezők hagyják jóvá." },
  });
  console.log(`Mintakonferencia: /konferenciak/${conf.slug} (résztvevő belépés: anna@example.com / Resztvevo123!)`);
}

main().finally(() => db.$disconnect());
