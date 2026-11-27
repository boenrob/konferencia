import { Checkbox } from "./forms";

type V = { showInDirectory?: boolean; showEmail?: boolean; showPhone?: boolean; showWhatsapp?: boolean; showViber?: boolean; showLinkedin?: boolean; showFacebook?: boolean };

export function VisibilityFields({ value }: { value?: V }) {
  const v = value ?? { showInDirectory: true, showEmail: true, showLinkedin: true };
  return (
    <fieldset className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <legend className="px-1 text-sm font-semibold text-slate-800">Mit láthatnak rólad a konferencia többi résztvevői?</legend>
      <p className="mb-3 text-xs text-slate-500">Csak az ugyanerre a konferenciára jelentkezők látják. Később a Fiókom oldalon módosítható.</p>
      <div className="grid gap-1 sm:grid-cols-2">
        <Checkbox name="showInDirectory" label="Megjelenek a résztvevők listájában" hint="Név, profilkép, szervezet, beosztás" defaultChecked={v.showInDirectory} />
        <Checkbox name="showEmail" label="E-mail cím" defaultChecked={v.showEmail} />
        <Checkbox name="showPhone" label="Telefonszám" defaultChecked={v.showPhone} />
        <Checkbox name="showWhatsapp" label="WhatsApp" defaultChecked={v.showWhatsapp} />
        <Checkbox name="showViber" label="Viber" defaultChecked={v.showViber} />
        <Checkbox name="showLinkedin" label="LinkedIn profil" defaultChecked={v.showLinkedin} />
        <Checkbox name="showFacebook" label="Facebook profil" defaultChecked={v.showFacebook} />
      </div>
    </fieldset>
  );
}
