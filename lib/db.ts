import { readFileSync, writeFileSync } from "node:fs";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { readKey } from "./key";

/** 문서 저장소. 실제 사이트는 Firestore, 내 컴퓨터 시험은 파일(LOCAL_STORE)을 쓴다. */
type Doc = Record<string, unknown>;
export type Row = Doc & { id: string };
interface Db {
  get(path: string): Promise<Row | null>;
  /** 이미 있으면 그대로 두고 false */
  create(path: string, d: Doc): Promise<boolean>;
  /** 없는 문서는 만들지 않고 false */
  update(path: string, d: Doc): Promise<boolean>;
  del(path: string): Promise<void>;
  list(coll: string): Promise<Row[]>;
  delTree(path: string): Promise<void>;
  delWhere(coll: string, field: string, value: string): Promise<void>;
}
const local = process.env.VERCEL ? undefined : process.env.LOCAL_STORE;
export const dbReady = !!(local || process.env.FIREBASE_SERVICE_ACCOUNT);

function fire(): Db {
  let fs: Firestore | undefined;
  const f = () => {
    if (fs) return fs;
    const old = getApps()[0], k = old ? null : readKey(process.env.FIREBASE_SERVICE_ACCOUNT!);
    const app = old ?? initializeApp({ credential: cert({ projectId: k!.project_id, clientEmail: k!.client_email, privateKey: k!.private_key }), projectId: k!.project_id });
    fs = getFirestore(app);
    try { fs.settings({ preferRest: true, ignoreUndefinedProperties: true }); } catch { /* 이미 정해졌으면 그대로 쓴다 */ }
    return fs;
  };
  const code = (e: unknown) => (e as { code?: number | string }).code;
  return {
    async get(p) { const s = await f().doc(p).get(); return s.exists ? { ...s.data(), id: s.id } : null; },
    async create(p, d) { try { await f().doc(p).create(d); return true; } catch (e) { if ([6, "already-exists"].includes(code(e)!)) return false; throw e; } },
    async update(p, d) { try { await f().doc(p).update(d); return true; } catch (e) { if ([5, "not-found"].includes(code(e)!)) return false; throw e; } },
    async del(p) { await f().doc(p).delete(); },
    async list(c) { return (await f().collection(c).limit(500).get()).docs.map((s) => ({ ...s.data(), id: s.id })); },
    async delTree(p) { await f().recursiveDelete(f().doc(p)); },
    async delWhere(c, k, v) { const q = await f().collection(c).where(k, "==", v).get(); const b = f().bulkWriter(); q.docs.forEach((s) => void b.delete(s.ref)); await b.close(); },
  };
}
function file(name: string): Db {
  const read = (): Record<string, Doc> => { try { return JSON.parse(readFileSync(name, "utf8")); } catch { return {}; } };
  const edit = <T,>(fn: (a: Record<string, Doc>) => T) => { const a = read(), r = fn(a); writeFileSync(name, JSON.stringify(a)); return r; };
  const id = (p: string) => p.split("/").pop()!;
  return {
    async get(p) { const d = read()[p]; return d ? { ...d, id: id(p) } : null; },
    async create(p, d) { return edit((a) => p in a ? false : (a[p] = d, true)); },
    async update(p, d) { return edit((a) => p in a ? (Object.assign(a[p], d), true) : false); },
    async del(p) { edit((a) => { delete a[p]; }); },
    async list(c) { return Object.entries(read()).filter(([p]) => p.startsWith(c + "/") && p.split("/").length === c.split("/").length + 1).map(([p, d]) => ({ ...d, id: id(p) })); },
    async delTree(p) { edit((a) => { for (const k in a) if (k === p || k.startsWith(p + "/")) delete a[k]; }); },
    async delWhere(c, k, v) { edit((a) => { for (const p in a) if (p.startsWith(c + "/") && a[p][k] === v) delete a[p]; }); },
  };
}
export const db: Db = local ? file(local) : fire();
