"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function AdminConferenceTabs({ id, slug, isAdmin }: { id: string; slug: string; isAdmin: boolean }) {
  const path = usePathname();
  const base = `/admin/konferenciak/${id}`;
  const items = [
    { href: base, label: "Alapadatok" },
    { href: `${base}/program`, label: "Program" },
    { href: `${base}/eloadok`, label: "Előadók" },
    { href: `${base}/resztvevok`, label: "Résztvevők" },
    { href: `/konferenciak/${slug}/forum`, label: "Fórum ↗" },
    ...(isAdmin ? [{ href: `${base}/szervezok`, label: "Szervezők" }] : []),
  ];
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto border-b border-slate-200">
      {items.map((it) => (
        <Link key={it.href} href={it.href} className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium ${path === it.href ? "border-brand-700 text-brand-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
