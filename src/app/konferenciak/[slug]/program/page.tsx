import { loadConference, loadProgram } from "@/services/conference";
import { ProgramList } from "@/components/conference";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { conference } = await loadConference(slug);
  const talks = await loadProgram(conference.id);
  return (
    <div className="max-w-4xl">
      <h2 className="mb-6 text-2xl font-bold">Program</h2>
      <ProgramList talks={talks} slug={slug} />
    </div>
  );
}
