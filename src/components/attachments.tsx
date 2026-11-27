import { Paperclip } from "lucide-react";
import type { ForumAttachment } from "@prisma/client";
import { formatSize } from "@/lib/format";

export function AttachmentList({ items }: { items: ForumAttachment[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {items.map((a) => (
        <li key={a.id}>
          <a href={`/api/files/forum/${a.id}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm hover:bg-slate-100">
            <Paperclip className="h-4 w-4 text-slate-400" />
            <span className="max-w-[220px] truncate">{a.fileName}</span>
            <span className="text-xs text-slate-400">{formatSize(a.size)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function FileInput({ name = "files" }: { name?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>Csatolmányok (privát, csak a résztvevők látják)</label>
      <input id={name} type="file" name={name} multiple className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-1 file:text-brand-800" />
    </div>
  );
}
