import Link from "next/link";
import { redirect } from "next/navigation";
import { loadConference } from "@/services/conference";
import { registrationBlocker } from "@/services/registration";
import { ApplyForm } from "./apply-form";
import { Alert } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { conference, user, participant, registration } = await loadConference(slug);
  if (participant) redirect(`/konferenciak/${slug}`);
  const blocker = await registrationBlocker(conference);
  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="text-2xl font-bold">Jelentkezés</h2>
      <p className="mt-1 text-slate-600">{conference.title}</p>
      <div className="mt-6">
        {blocker ? (
          <Alert tone="warning">{blocker} <Link href={`/konferenciak/${slug}`} className="link">Vissza</Link></Alert>
        ) : (
          <div className="card p-6 sm:p-8">
            <ApplyForm
              conferenceId={conference.id}
              user={user ? { name: user.name, email: user.email, organization: user.organization, jobTitle: user.jobTitle, phone: user.phone, whatsapp: user.whatsapp, viber: user.viber, linkedinUrl: user.linkedinUrl, facebookUrl: user.facebookUrl } : null}
              visibility={registration ?? undefined}
            />
          </div>
        )}
      </div>
    </div>
  );
}
