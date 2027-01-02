import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID } from "node:crypto";
import { db } from "./db";
import { dropFiles, openFile, saveFile } from "./files";
/** 손님 정보의 암호. 열쇠는 사람마다 하나이며, 주문과 다른 곳(비공개 보관함)에 둔다. 열쇠를 지우면 남은 글자도 열 수 없다. */
const held = new Map<string, Buffer>();
const at = (uid: string) => `users/${uid}/private/key`;
async function load(path: string) {
  const old = held.get(path); if (old) return old;
  const f = await openFile(path); if (!f) throw new Error("열쇠 없음");
  const k = Buffer.from(await new Response(f as BodyInit).arrayBuffer()); if (k.length !== 32) throw new Error("열쇠 길이");
  if (held.size > 200) held.clear(); held.set(path, k); return k;
}
export async function keyOf(uid: string, make = false): Promise<Buffer | null> {
  const d = await db.get(at(uid)); if (d) return load(String(d.path));
  if (!make) return null;
  const path = `keys/${uid}/${randomUUID()}`;
  await saveFile(path, randomBytes(32), "application/octet-stream");
  /** 동시에 두 번 만들면 먼저 적힌 것을 쓴다. */
  if (!(await db.create(at(uid), { path }))) { await dropFiles([path]); return keyOf(uid); }
  return load(path);
}
export function seal(key: Buffer, v: unknown, bind: string): string { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key, iv); c.setAAD(Buffer.from(bind)); const b = Buffer.concat([c.update(JSON.stringify(v), "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString("base64"); }
export function unseal<T>(key: Buffer, s: string, bind: string): T | null { try { const b = Buffer.from(s, "base64"), d = createDecipheriv("aes-256-gcm", key, b.subarray(0, 12)); d.setAAD(Buffer.from(bind)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")); } catch { return null; } }
/** 같은 사람인지 견주는 표. 열쇠 없이는 이름이나 주소를 되짚을 수 없다. */
export const mark = (key: Buffer, s: string) => createHmac("sha256", key).update(s).digest("hex").slice(0, 32);
