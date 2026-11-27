import { CalendarDays } from "lucide-react";

/** Jól látható címke: melyik konferencia fórumáról van szó. */
export function ForumConferenceLabel({ title }: { title: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
      <CalendarDays className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{title}</span>
    </span>
  );
}
