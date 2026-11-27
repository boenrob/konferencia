import { Field, TextArea } from "./forms";

type P = { name?: string; organization?: string | null; jobTitle?: string | null; phone?: string | null; whatsapp?: string | null; viber?: string | null; linkedinUrl?: string | null; facebookUrl?: string | null; bio?: string | null };

export function ProfileFields({ user, withBio = false }: { user?: P; withBio?: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field name="name" label="Teljes név" required defaultValue={user?.name} autoComplete="name" className="sm:col-span-2" />
      <Field name="organization" label="Szervezet / cég" defaultValue={user?.organization} autoComplete="organization" />
      <Field name="jobTitle" label="Beosztás" defaultValue={user?.jobTitle} autoComplete="organization-title" />
      <Field name="phone" label="Telefonszám" type="tel" defaultValue={user?.phone} placeholder="+36 30 123 4567" autoComplete="tel" />
      <Field name="whatsapp" label="WhatsApp" type="tel" defaultValue={user?.whatsapp} placeholder="+36 30 123 4567" />
      <Field name="viber" label="Viber" type="tel" defaultValue={user?.viber} placeholder="+36 30 123 4567" />
      <Field name="linkedinUrl" label="LinkedIn profil" defaultValue={user?.linkedinUrl} placeholder="linkedin.com/in/neved" className="sm:col-start-1" />
      <Field name="facebookUrl" label="Facebook profil" defaultValue={user?.facebookUrl} placeholder="facebook.com/neved" />
      {withBio && <TextArea name="bio" label="Bemutatkozás" defaultValue={user?.bio} rows={3} className="sm:col-span-2" hint="Rövid bemutatkozás a többi résztvevő számára." />}
    </div>
  );
}
