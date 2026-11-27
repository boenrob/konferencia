import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarRange, LayoutDashboard, Users } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { hasAnyManagement } from "@/lib/permissions";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/admin");
  if (!(await hasAnyManagement(user))) redirect("/");
  const links = [
    { href: "/admin", label: "Áttekintés", icon: LayoutDashboard },
    { href: "/admin/konferenciak", label: "Konferenciák", icon: CalendarRange },
    ...(user.role === "ADMIN" ? [{ href: "/admin/felhasznalok", label: "Felhasználók", icon: Users }] : []),
  ];
  return (
    <div className="container-page grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
      <aside>
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{user.role === "ADMIN" ? "Adminisztráció" : "Szervezői felület"}</p>
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-white hover:shadow-sm">
              <l.icon className="h-4 w-4 text-slate-400" />{l.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
