"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

/** Megosztás: mobilon a rendszer megosztó menüje (Messenger, WhatsApp, e-mail…), asztali gépen vágólapra másolás. */
export function ShareButton({ url, title, text, label = "Navigációs link megosztása", className = "btn-secondary w-full" }: { url: string; title: string; text?: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (typeof navigator !== "undefined" && "share" in navigator && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        /* a felhasználó bezárta – másolásra váltunk */
      }
    }
    await navigator.clipboard.writeText(text ? `${text}\n${url}` : url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }
  return (
    <button type="button" onClick={share} className={className}>
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
      {copied ? "Link kimásolva" : label}
    </button>
  );
}
