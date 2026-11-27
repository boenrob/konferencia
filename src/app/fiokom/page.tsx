import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateRange } from "@/lib/format";
import { ActionForm, ConfirmButton, Field, SubmitButton } from "@/components/forms";
import { ProfileFields } from "@/components/profile-fields";
import { VisibilityFields } from "@/components/visibility-fields";
import { Alert, Avatar, Badge, CardSection, EmptyState, PageHeader } from "@/components/ui";
import { cancelRegistrationAction, changePasswordAction, removeAvatarAction, resendVerificationAction, updateProfileAction, updateVisibilityAction, uploadAvatarAction } from "./actions";
import { avatarUrl } from "@/lib/avatar";

export const metadata = { title: "Fiókom" };

export default async function Page({ searchParams }: { searchParams: Promise<{ udv?: string }> }) {
  const user = await requireUser("/fiokom");
  const { udv } = await searchParams;
  const regs = await db.registration.findMany({
    where: { userId: user.id },
    include: { conference: true },
    orderBy: { conference: { startDate: "desc" } },
  });
  const now = new Date();
  const active = regs.filter((r) => r.status === "REGISTERED");
  const cancelled = regs.filter((r) => r.status === "CANCELLED");
  return (
    <div className="container-page py-12">
      <PageHeader title="Fiókom" subtitle={user.email} actions={<Link href="/konferenciak" className="btn-primary">Jelentkezés újabb konferenciára</Link>} />
      <div className="space-y-4">
        {udv && <Alert tone="success">Sikeres regisztráció! Mostantól egy kattintással jelentkezhetsz bármelyik konferenciára.</Alert>}
        {!user.emailVerifiedAt && (
          <Alert tone="warning">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>Az e-mail címed még nincs megerősítve. Nézd meg a postafiókodat.</span>
              <form action={resendVerificationAction}><button className="link text-sm">Megerősítő levél újraküldése</button></form>
            </div>
          </Alert>
        )}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <h2 className="text-xl font-bold">Jelentkezéseim</h2>
          {active.length === 0 && <EmptyState title="Még nem jelentkeztél konferenciára" action={<Link href="/konferenciak" className="btn-primary">Konferenciák böngészése</Link>} />}
          {active.map((r) => {
            const past = r.conference.endDate < now;
            return (
              <div key={r.id} className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Link href={`/konferenciak/${r.conference.slug}`} className="text-lg font-semibold hover:text-brand-800">{r.conference.title}</Link>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />{formatDateRange(r.conference.startDate, r.conference.endDate)}</span>
                      {r.conference.location && <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" />{r.conference.location}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {past ? <Badge>Lezajlott</Badge> : <Badge color="green">Jelentkezve</Badge>}
                    {r.paymentStatus === "PENDING" && <Badge color="yellow">Fizetésre vár</Badge>}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href={`/konferenciak/${r.conference.slug}/forum`} className="btn-secondary btn-sm">Résztvevői felület</Link>
                  <Link href={`/konferenciak/${r.conference.slug}/uzenetek`} className="btn-secondary btn-sm">Üzenetek</Link>
                  {!past && (
                    <ConfirmButton action={cancelRegistrationAction} hidden={{ registrationId: r.id }} confirm={`Biztosan lemondod a jelentkezést: ${r.conference.title}?`} className="btn-ghost btn-sm text-red-600">
                      Jelentkezés lemondása
                    </ConfirmButton>
                  )}
                </div>
                <details className="mt-4 rounded-xl border border-slate-200">
                  <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium text-slate-700">Láthatósági beállítások</summary>
                  <div className="p-4 pt-0">
                    <ActionForm action={updateVisibilityAction}>
                      <input type="hidden" name="registrationId" value={r.id} />
                      <VisibilityFields value={r} />
                      <SubmitButton className="btn-secondary btn-sm">Mentés</SubmitButton>
                    </ActionForm>
                  </div>
                </details>
              </div>
            );
          })}
          {cancelled.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-500">Lemondott jelentkezések</h3>
              <ul className="card divide-y divide-slate-100">
                {cancelled.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 p-4 text-sm">
                    <span>{r.conference.title}</span>
                    {r.conference.endDate >= now && <Link href={`/konferenciak/${r.conference.slug}/jelentkezes`} className="link">Újra jelentkezem</Link>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="space-y-6">
          <CardSection title="Profilkép" description="A konferenciák résztvevői látják a listában, az üzeneteknél és a fórumban.">
            <div className="flex items-center gap-4">
              <Avatar name={user.name} size={72} src={avatarUrl(user)} />
              <div className="min-w-0 flex-1">
                <ActionForm action={uploadAvatarAction} resetOnSuccess className="space-y-3">
                  <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp,image/gif" required className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-800" />
                  <div className="flex flex-wrap items-center gap-2">
                    <SubmitButton className="btn-primary btn-sm" pendingText="Feltöltés…">Kép feltöltése</SubmitButton>
                    <span className="text-xs text-slate-500">JPG, PNG, WEBP · max. 5 MB</span>
                  </div>
                </ActionForm>
                {user.avatarKey && <div className="mt-2"><ConfirmButton action={removeAvatarAction} confirm="Törlöd a profilképet?" className="btn-ghost btn-sm text-red-600">Kép törlése</ConfirmButton></div>}
              </div>
            </div>
          </CardSection>
          <CardSection title="Személyes adatok" description="Ezeket az adatokat használjuk minden jelentkezésednél.">
            <ActionForm action={updateProfileAction}>
              <ProfileFields user={user} withBio />
              <SubmitButton>Mentés</SubmitButton>
            </ActionForm>
          </CardSection>
          <CardSection title="Jelszó módosítása">
            <ActionForm action={changePasswordAction} resetOnSuccess>
              {user.passwordHash && <Field name="current" label="Jelenlegi jelszó" type="password" required autoComplete="current-password" />}
              <Field name="password" label="Új jelszó" type="password" required autoComplete="new-password" />
              <SubmitButton className="btn-secondary">Jelszó módosítása</SubmitButton>
            </ActionForm>
          </CardSection>
        </div>
      </div>
    </div>
  );
}
