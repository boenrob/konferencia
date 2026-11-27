import "server-only";
import { storage } from "./storage";

export async function serveStoredFile(key: string, fileName: string, mimeType: string, inline: boolean) {
  const obj = await storage().get(key);
  if (!obj) return new Response("A fájl nem található.", { status: 404 });
  const disposition = inline ? "inline" : "attachment";
  const body = obj.body instanceof Buffer ? new Uint8Array(obj.body) : obj.body;
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": mimeType,
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      ...(obj.size ? { "Content-Length": String(obj.size) } : {}),
      "Cache-Control": "private, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
