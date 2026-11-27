import { requireConferenceMember } from "@/lib/permissions";
import { ActionForm, Field, SubmitButton, TextArea } from "@/components/forms";
import { FileInput } from "@/components/attachments";
import { Alert } from "@/components/ui";
import { createTopicAction } from "../../community-actions";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { manager } = await requireConferenceMember(slug);
  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-6 text-2xl font-bold">Új fórumtéma</h2>
      <div className="card p-6">
        <ActionForm action={createTopicAction}>
          {!manager && <Alert>A témát a szervezők jóváhagyása után látják a többiek.</Alert>}
          <input type="hidden" name="slug" value={slug} />
          <Field name="title" label="Cím" required />
          <TextArea name="body" label="Szöveg" rows={8} required />
          <FileInput />
          <SubmitButton pendingText="Mentés…">Téma indítása</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
