import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";

const STORAGE_ROOT = path.join(process.cwd(), "storage", "uploads");

export function ensureStorageDir() {
  if (!fs.existsSync(STORAGE_ROOT)) {
    fs.mkdirSync(STORAGE_ROOT, { recursive: true });
  }
}

export function buildStoragePath(filename: string) {
  const ext = path.extname(filename);
  const safeName = `${Date.now()}-${randomUUID()}${ext}`;
  return path.join(STORAGE_ROOT, safeName);
}

export function saveFile(buffer: Buffer, filePath: string) {
  ensureStorageDir();
  fs.writeFileSync(filePath, buffer);
}
