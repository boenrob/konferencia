import { Download, ExternalLink, FileText, Lock, PlayCircle } from "lucide-react";
import type { Material } from "@prisma/client";
import { formatSize } from "@/lib/format";
import { embedUrl } from "@/lib/video";
import { deleteMaterialAction } from "@/app/actions/materials";
import { Badge, EmptyState } from "./ui";
import { ConfirmButton } from "./forms";

export function MaterialList({ materials, canView, canEdit }: { materials: Material[]; canView: boolean; canEdit: boolean }) {
  if (materials.length === 0) return <EmptyState title="Még nincs feltöltött anyag" text="Az előadás anyagai később is felkerülhetnek." />;
  return (
    <ul className="space-y-4">
      {materials.map((m) => {
        const locked = m.visibility === "PARTICIPANTS" && !canView;
        const embed = m.kind === "VIDEO_LINK" && m.url ? embedUrl(m.url) : null;
        return (
          <li key={m.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                  {m.kind === "VIDEO_LINK" ? <PlayCircle className="h-5 w-5" /> : m.kind === "LINK" ? <ExternalLink className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                </span>
                <div className="min-w-0">
                  <p className="font-medium">{m.title}</p>
                  <p className="text-xs text-slate-500">
                    {m.kind === "FILE" && `${m.fileName} · ${formatSize(m.size)}`}
                    {m.kind !== "FILE" && m.url && !locked && <span className="break-all">{m.url}</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {m.visibility === "PARTICIPANTS" ? <Badge color="yellow">Csak résztvevőknek</Badge> : <Badge color="green">Nyilvános</Badge>}
                {locked ? (
                  <span className="inline-flex items-center gap-1 text-sm text-slate-500"><Lock className="h-4 w-4" />Zárolt</span>
                ) : m.kind === "FILE" ? (
                  <a href={`/api/files/material/${m.id}`} className="btn-secondary btn-sm"><Download className="h-4 w-4" />Letöltés</a>
                ) : m.url ? (
                  <a href={m.url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm"><ExternalLink className="h-4 w-4" />Megnyitás</a>
                ) : null}
                {canEdit && <ConfirmButton action={deleteMaterialAction} hidden={{ id: m.id }} confirm="Biztosan törlöd az anyagot?" className="btn-ghost btn-sm text-red-600">Törlés</ConfirmButton>}
              </div>
            </div>
            {!locked && embed && (
              <div className="mt-4 aspect-video overflow-hidden rounded-xl bg-black">
                <iframe src={embed} title={m.title} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture" allowFullScreen />
              </div>
            )}
            {!locked && m.kind === "FILE" && m.mimeType?.startsWith("video/") && (
              <video controls preload="metadata" className="mt-4 w-full rounded-xl bg-black" src={`/api/files/material/${m.id}?inline=1`} />
            )}
            {!locked && m.kind === "TEXT" && m.content && <div className="prose-text mt-4 rounded-lg bg-slate-50 p-4 text-sm">{m.content}</div>}
          </li>
        );
      })}
    </ul>
  );
}
