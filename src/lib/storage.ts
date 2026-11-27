import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export interface StorageDriver {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: ReadableStream | Buffer; size?: number } | null>;
  delete(key: string): Promise<void>;
}

class LocalStorage implements StorageDriver {
  constructor(private root: string) {}
  private resolve(key: string) {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(path.resolve(this.root))) throw new Error("Érvénytelen kulcs");
    return full;
  }
  async put(key: string, data: Buffer) {
    const full = this.resolve(key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  }
  async get(key: string) {
    try {
      const body = await fs.readFile(this.resolve(key));
      return { body, size: body.length };
    } catch {
      return null;
    }
  }
  async delete(key: string) {
    await fs.rm(this.resolve(key), { force: true });
  }
}

class S3Storage implements StorageDriver {
  private client = new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: !!process.env.S3_ENDPOINT,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
    },
  });
  private bucket = process.env.S3_BUCKET || "";
  async put(key: string, data: Buffer, contentType: string) {
    await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: data, ContentType: contentType }));
  }
  async get(key: string) {
    try {
      const res = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      if (!res.Body) return null;
      return { body: res.Body.transformToWebStream() as ReadableStream, size: res.ContentLength };
    } catch {
      return null;
    }
  }
  async delete(key: string) {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }
}

let driver: StorageDriver | null = null;
export function storage(): StorageDriver {
  driver ??= process.env.STORAGE_DRIVER === "s3"
    ? new S3Storage()
    : new LocalStorage(process.env.LOCAL_UPLOAD_DIR || "./uploads");
  return driver;
}

export const maxUploadBytes = () => Number(process.env.MAX_UPLOAD_MB || 100) * 1024 * 1024;

/** Feltölt egy fájlt, és visszaadja a tárolási metaadatokat. */
export async function saveUpload(file: File, prefix: string) {
  if (file.size === 0) throw new Error("Üres fájl.");
  if (file.size > maxUploadBytes()) throw new Error(`A fájl túl nagy (max. ${process.env.MAX_UPLOAD_MB || 100} MB).`);
  const safeName = file.name.replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(-120) || "fajl";
  const key = `${prefix}/${randomUUID()}-${safeName}`;
  const mimeType = file.type || "application/octet-stream";
  await storage().put(key, Buffer.from(await file.arrayBuffer()), mimeType);
  return { storageKey: key, fileName: file.name, mimeType, size: file.size };
}
