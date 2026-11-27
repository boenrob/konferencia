import Link from "next/link";
import { CalendarDays, Menu, Shield, UserRound } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { hasAnyManagement } from "@/lib/permissions";
import { logoutAction } from "@/app/(auth)/actions";

export async function Header() {
  const user = await getCurrentUser();
  const manager = await hasAnyManagement(user);
  const appName = process.env.APP_NAME || "Konferencia";
  const nav = [
    { href: "/konferenciak", label: "Konferenciák" },
    ...(user ? [{ href: "/forumok", label: "Fórumok" }, { href: "/fiokom", label: "Fiókom" }] : []),
    ...(manager ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-brand-950">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-800 text-white">
            <CalendarDays className="h-5 w-5" />
          </span>
          <span className="text-lg">{appName}</span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="btn-ghost">
              {n.href === "/admin" && <Shield className="h-4 w-4" />}
              {n.label}
            </Link>
          ))}
          {user ? (
            <div className="ml-2 flex items-center gap-2 border-l border-slate-200 pl-3">
              <span className="flex items-center gap-1.5 text-sm text-slate-600"><UserRound className="h-4 w-4" />{user.name}</span>
              <form action={logoutAction}><button className="btn-secondary btn-sm">Kilépés</button></form>
            </div>
          ) : (
            <div className="ml-2 flex items-center gap-2">
              <Link href="/belepes" className="btn-ghost">Belépés</Link>
              <Link href="/regisztracio" className="btn-primary">Regisztráció</Link>
            </div>
          )}
        </nav>
        <details className="relative md:hidden">
          <summary className="btn-ghost list-none cursor-pointer" aria-label="Menü"><Menu className="h-5 w-5" /></summary>
          <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-50">{n.label}</Link>
            ))}
            <div className="my-2 border-t border-slate-100" />
            {user ? (
              <form action={logoutAction}><button className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">Kilépés ({user.name})</button></form>
            ) : (
              <>
                <Link href="/belepes" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-50">Belépés</Link>
                <Link href="/regisztracio" className="block rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-slate-50">Regisztráció</Link>
              </>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}

export function Footer() {
  const appName = process.env.APP_NAME || "Konferencia";
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="container-page flex flex-col gap-2 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} {appName}. Minden jog fenntartva.</p>
        <div className="flex gap-4">
          <Link href="/konferenciak" className="hover:text-slate-800">Konferenciák</Link>
          <Link href="/adatvedelem" className="hover:text-slate-800">Adatvédelem</Link>
        </div>
      </div>
    </footer>
  );
}
