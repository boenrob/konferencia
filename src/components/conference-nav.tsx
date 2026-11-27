"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function ConferenceNav({ slug, member, unread }: { slug: string; member: boolean; unread: number }) {
  const path = usePathname();
  const base = `/konferenciak/${slug}`;
  const items = [
    { href: base, label: "Áttekintés", match: (p: string) => p === base || p.startsWith(`${base}/jelentkezes`) },
    { href: `${base}/program`, label: "Program", match: (p: string) => p.startsWith(`${base}/program`) || p.startsWith(`${base}/eloadasok`) },
    { href: `${base}/eloadok`, label: "Előadók", match: (p: string) => p.startsWith(`${base}/eloadok`) },
    ...(member
      ? [
          { href: `${base}/resztvevok`, label: "Résztvevők", match: (p: string) => p.startsWith(`${base}/resztvevok`) },
          { href: `${base}/uzenetek`, label: unread ? `Üzenetek (${unread})` : "Üzenetek", match: (p: string) => p.startsWith(`${base}/uzenetek`) },
          { href: `${base}/forum`, label: "Fórum", match: (p: string) => p.startsWith(`${base}/forum`) },
        ]
      : []),
  ];
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto">
      {items.map((it) => {
        const active = it.match(path);
        return (
          <Link key={it.href} href={it.href} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition ${active ? "border-brand-700 text-brand-800" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
