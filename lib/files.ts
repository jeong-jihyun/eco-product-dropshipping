import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { del, get, list, put } from "@vercel/blob";
/** 인증서 보관함. 실제 사이트는 Vercel Blob(비공개), 내 컴퓨터 시험은 폴더를 쓴다. */
const dir = !process.env.VERCEL && process.env.LOCAL_STORE ? process.env.LOCAL_STORE + ".files" : null;
export const filesReady = () => !!(dir || process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
export async function saveFile(path: string, body: Buffer, type: string) {
  if (dir) { const p = join(dir, path); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, body); return; }
  await put(path, body, { access: "private", contentType: type, addRandomSuffix: false });
}
export async function openFile(path: string): Promise<ReadableStream | Uint8Array<ArrayBuffer> | null> {
  if (dir) { try { return new Uint8Array(readFileSync(join(dir, path))); } catch { return null; } }
  const r = await get(path, { access: "private" });
  return r?.statusCode === 200 ? r.stream : null;
}
export async function dropFiles(paths: string[]) {
  if (!paths.length) return;
  if (dir) { for (const p of paths) rmSync(join(dir, p), { force: true }); return; }
  await del(paths);
}
export async function checkFiles() {
  if (!filesReady()) return "no-key";
  if (dir) return "ok";
  try { await list({ limit: 1 }); return "ok"; } catch (e) { console.error("checkFiles", e instanceof Error ? e.message.slice(0, 200) : ""); return "error"; }
}
