import { db } from "@/lib/db";
import { loadConference } from "@/services/conference";
import { SpeakerGrid } from "@/components/conference";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { conference } = await loadConference(slug);
  const speakers = await db.speaker.findMany({ where: { conferenceId: conference.id }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
  return (
    <div>
      <h2 className="mb-6 text-2xl font-bold">Előadók</h2>
      <SpeakerGrid speakers={speakers} />
    </div>
  );
}
