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
  /** 있는 것만 돌려준다 */
  some(coll: string, ids: string[]): Promise<Row[]>;
  find(coll: string, field: string, value: string, max: number): Promise<Row[]>;
  /** field가 큰 것부터 */
  recent(coll: string, field: string, max: number): Promise<Row[]>;
  /** 한꺼번에 쓴다. set은 문서를 통째로 바꾸고, patch는 있는 문서만 고치며 null 칸은 null로 남긴다. */
  many(coll: string, ops: { id: string; set?: Doc; patch?: Doc; del?: true }[]): Promise<void>;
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
    async some(c, ids) { const out: Row[] = []; for (let i = 0; i < ids.length; i += 300) out.push(...(await f().getAll(...ids.slice(i, i + 300).map((x) => f().doc(`${c}/${x}`)))).flatMap((s) => s.exists ? [{ ...s.data(), id: s.id }] : [])); return out; },
    async find(c, k, v, n) { return (await f().collection(c).where(k, "==", v).limit(n).get()).docs.map((s) => ({ ...s.data(), id: s.id })); },
    async recent(c, k, n) { return (await f().collection(c).orderBy(k, "desc").limit(n).get()).docs.map((s) => ({ ...s.data(), id: s.id })); },
    async many(c, ops) { for (let i = 0; i < ops.length; i += 400) { const b = f().batch(); for (const o of ops.slice(i, i + 400)) { const r = f().doc(`${c}/${o.id}`); if (o.del) b.delete(r); else if (o.set) b.set(r, o.set); else b.update(r, o.patch ?? {}); } await b.commit(); } },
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
    async some(c, ids) { const a = read(); return ids.flatMap((x) => a[`${c}/${x}`] ? [{ ...a[`${c}/${x}`], id: x }] : []); },
    async find(c, k, v, n) { return (await this.list(c)).filter((x) => x[k] === v).slice(0, n); },
    async recent(c, k, n) { return (await this.list(c)).filter((x) => x[k] !== undefined).sort((x, y) => String(y[k]).localeCompare(String(x[k]))).slice(0, n); },
    async many(c, ops) { edit((a) => { for (const o of ops) { const p = `${c}/${o.id}`; if (o.del) delete a[p]; else if (o.set) a[p] = o.set; else if (p in a) Object.assign(a[p], o.patch); else throw new Error("not-found"); } }); },
    async delTree(p) { edit((a) => { for (const k in a) if (k === p || k.startsWith(p + "/")) delete a[k]; }); },
    async delWhere(c, k, v) { edit((a) => { for (const p in a) if (p.startsWith(c + "/") && a[p][k] === v) delete a[p]; }); },
  };
}
export const db: Db = local ? file(local) : fire();
