import { requireAdmin } from "@/lib/auth";
import { ConferenceForm } from "@/components/conference-form";
import { PageHeader } from "@/components/ui";
import { createConferenceAction } from "../../actions";

export default async function Page() {
  await requireAdmin();
  return (
    <div className="max-w-3xl">
      <PageHeader title="Új konferencia" />
      <ConferenceForm action={createConferenceAction} />
    </div>
  );
}
