import { createHash, randomUUID } from "node:crypto";
import { firstPrice, type Price } from "./calc";
import { MAX_TOTAL, type Cert, type CertFile } from "./cert";
import { diff, type Claim } from "./claim";
import { db, type Row } from "./db";
import { dropFiles, saveFile } from "./files";
import { pics, readDoc } from "./page";
import { content, points, type Approval, type Log } from "./sale";
import type { Info } from "./info";
import type { Form } from "./order";
import type { Detail } from "./wholesale";

/** 이용자가 등록한 도매꾹 일괄주문 양식 */
export type FormFile = Form & { path: string; name: string; ext: string };
export type Shop = { shop: string; alertDays: number; minMargin: number };
export type User = Shop & { form?: FormFile | null; id: string; name: string; provider: string };
export type Product = Price & { id: string; name: string; img: string; supplier: string; area: string; merge: boolean | "y" | "n" | "c"; createdAt: string; shipType?: string; photoOk?: boolean; minResale?: number; unit?: number; cert?: Cert | null; certFile?: CertFile | null; claim?: Claim | null; approval?: Approval | null; recheck?: boolean; log?: Log[]; priced?: boolean; listedAt?: string | null; info?: Info; pics?: Pic[] };
/** 판매 글에 직접 올린 사진 */
export type Pic = { id: string; path: string; type: string; size: number; at: string };
export const NEW_SHOP: Shop = { shop: "내 가게", alertDays: 90, minMargin: 15 };
const now = () => new Date().toISOString();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

/** 로그인 회사의 회원 번호는 그대로 두지 않고 되돌릴 수 없는 값으로 바꿔 쓴다. */
export async function signIn(provider: string, providerId: string, name: string) {
  const id = `${provider}_${sha(`${provider}:${providerId}`).slice(0, 40)}`;
  await db.create(`users/${id}`, { ...NEW_SHOP, name: name || "회원", provider, createdAt: now() });
  return id;
}
export async function openSession(token: string, uid: string, days: number) { await db.create(`sessions/${sha(token)}`, { uid, expiresAt: new Date(Date.now() + days * 864e5).toISOString() }); }
export async function closeSession(token: string) { await db.del(`sessions/${sha(token)}`); }
export async function sessionUser(token: string): Promise<User | null> {
  const path = `sessions/${sha(token)}`, s = await db.get(path);
  if (!s) return null;
  if (String(s.expiresAt) < now()) { await db.del(path); return null; }
  return (await db.get(`users/${s.uid}`)) as User | null;
}
const mine = (uid: string) => `users/${uid}/products`;
const byNew = (a: Row, b: Row) => String(b.createdAt).localeCompare(String(a.createdAt));
export const listProducts = async (uid: string) => (await db.list(mine(uid))).sort(byNew) as unknown as Product[];
/** d로 시작하면 도매매 상품, p로 시작하면 1단계에서 담은 연습용 상품 */
export const isProductId = (id: string) => /^(p\d|d\d{3,12})$/.test(id);
export const getProduct = async (uid: string, id: string) => isProductId(id) ? (await db.get(`${mine(uid)}/${id}`)) as unknown as Product | null : null;
export const MAX_PRODUCTS = 300;
export async function addProduct(uid: string, m: Detail) {
  const path = `${mine(uid)}/${m.id}`;
  if (await db.get(path)) return true;
  if ((await db.list(mine(uid))).length >= MAX_PRODUCTS) return false;
  await db.create(path, { name: m.name, img: m.img, supplier: m.supplier, area: "", merge: m.merge, shipType: m.shipType, photoOk: m.photoOk, minResale: m.minResale, unit: m.unit, info: m.info, priced: false, ...firstPrice(m.supply, m.ship, m.minResale), createdAt: now() });
  return true;
}
type Who = { id: string; name: string };
const put = (log: Log[] | undefined, ...more: Log[]) => [...(log ?? []), ...more].slice(-30);
export const sign = (p: Product) => sha(content(p)).slice(0, 32);
/** 가격, 인증, 문구를 바꾼다. 승인한 뒤 내용이 달라지면 승인을 풀고 기록한다. */
async function change(u: Who, id: string, patch: Partial<Product>, what: string, edit?: Log) {
  const p = await getProduct(u.id, id);
  if (!p) return false;
  const off = !!p.approval && sign(p) !== sign({ ...p, ...patch }), more: Log[] = [...(edit ? [edit] : []), ...(off ? [{ at: now(), by: u.name, act: "승인 풀림" as const, note: `${what} 바뀜` }] : [])];
  return db.update(`${mine(u.id)}/${id}`, { ...patch, ...(off ? { approval: null, recheck: true, listedAt: null } : {}), ...(more.length ? { log: put(p.log, ...more) } : {}), updatedAt: now() });
}
export const savePrice = (u: Who, id: string, p: Price) => change(u, id, { ...p, priced: true }, "가격");
export const saveCert = (u: Who, id: string, cert: Cert | null) => change(u, id, { cert }, "인증");
export async function saveClaim(u: Who, id: string, old: Claim | null | undefined, claim: Omit<Claim, "checkedAt">) {
  const d = diff(old?.text ?? "", claim.text), ok = await change(u, id, { claim: { ...claim, checkedAt: now() } }, "문구", old && (d.out.length || d.in.length) ? { at: now(), by: u.name, act: "문구 수정", ...d } : undefined);
  if (ok) await tidyPics(u.id, id).catch((e) => console.error("tidyPics", e instanceof Error ? e.message : e));
  return ok;
}
/** 저장한 글에 없고 올린 지 하루가 지난 사진을 지운다. 하루는 되돌리기를 위해 둔다. */
async function tidyPics(uid: string, id: string) {
  const p = await getProduct(uid, id), used = new Set(p?.claim?.doc ? pics(readDoc(p.claim.doc, id) ?? { type: "doc" }) : []), old = (p?.pics ?? []).filter((x) => !used.has(x.id) && x.at < new Date(Date.now() - 864e5).toISOString());
  if (!old.length) return;
  await db.update(`${mine(uid)}/${id}`, { pics: p!.pics!.filter((x) => !old.includes(x)) });
  await drop(old.map((x) => x.path));
}
const weight = (x: Product) => (x.certFile?.size ?? 0) + (x.pics ?? []).reduce((a, b) => a + b.size, 0);
export const MAX_PICS = 60;
export async function savePic(uid: string, id: string, body: Buffer, kind: { ext: string; type: string }): Promise<{ pic: string } | "gone" | "full" | "many"> {
  const all = await listProducts(uid), p = all.find((x) => x.id === id);
  if (!p) return "gone";
  if ((p.pics?.length ?? 0) >= MAX_PICS) return "many";
  if (all.reduce((a, x) => a + weight(x), body.length) > MAX_TOTAL) return "full";
  const pic = randomUUID(), path = `pics/${uid}/${id}/${pic}.${kind.ext}`;
  await saveFile(path, body, kind.type);
  const ok = await db.update(`${mine(uid)}/${id}`, { pics: [...(p.pics ?? []), { id: pic, path, type: kind.type, size: body.length, at: now() }] }).catch(async (e) => { await drop([path]); throw e; });
  if (!ok) { await drop([path]); return "gone"; }
  return { pic };
}
/** 제품 정보를 새로 받는다. 글에 이미 쓴 사진의 번호가 바뀌지 않게 새 사진은 뒤에 붙인다. */
export async function saveInfo(uid: string, p: Product, info: Info): Promise<Info> {
  const old = p.info?.v === 2 ? p.info.photos : [], next = { ...info, photos: [...old, ...info.photos.filter((x) => !old.includes(x))].slice(0, 99) };
  await db.update(`${mine(uid)}/${p.id}`, { info: next });
  return next;
}
/** 화면에서 본 내용(seen)과 지금 저장된 내용이 같을 때만 승인한다. */
export async function approve(u: Who & { minMargin: number }, id: string, seen: string): Promise<"ok" | "gone" | "changed" | "lack"> {
  const p = await getProduct(u.id, id), at = now();
  if (!p) return "gone";
  if (sign(p) !== seen) return "changed";
  if (points(p, u.minMargin).some((x) => !x.ok)) return "lack";
  if (p.approval) return "ok";
  return await db.update(`${mine(u.id)}/${id}`, { approval: { at, by: u.name }, recheck: false, log: put(p.log, { at, by: u.name, act: "승인" }), updatedAt: at }) ? "ok" : "gone";
}
export async function stopSale(u: Who, id: string) {
  const p = await getProduct(u.id, id);
  if (!p) return false;
  return !p.approval || db.update(`${mine(u.id)}/${id}`, { approval: null, recheck: false, listedAt: null, log: put(p.log, { at: now(), by: u.name, act: "멈춤" }), updatedAt: now() });
}
/** 판매처에 올렸다는 표시. 승인이 유효할 때만 남긴다. */
export async function markListed(u: Who & { minMargin: number }, id: string): Promise<"ok" | "gone" | "lack"> {
  const p = await getProduct(u.id, id), at = now();
  if (!p) return "gone";
  if (!p.approval || points(p, u.minMargin).some((x) => !x.ok)) return "lack";
  return p.listedAt || await db.update(`${mine(u.id)}/${id}`, { listedAt: at, log: put(p.log, { at, by: u.name, act: "판매처 등록" }), updatedAt: at }) ? "ok" : "gone";
}
/** 파일은 상품 기록이 바뀐 뒤에 지운다. 지우기에 실패해도 화면은 이어지고 기록만 남긴다. */
const drop = (paths: string[]) => dropFiles(paths).catch((e) => console.error("dropFiles", paths.length, e instanceof Error ? e.message : e));
export async function saveCertFile(uid: string, id: string, body: Buffer, kind: { ext: string; type: string }, name: string): Promise<"ok" | "gone" | "full"> {
  const list = await listProducts(uid), p = list.find((x) => x.id === id);
  if (!p) return "gone";
  if (list.reduce((a, x) => a + weight(x) - (x.id === id ? x.certFile?.size ?? 0 : 0), body.length) > MAX_TOTAL) return "full";
  const path = `certs/${uid}/${id}/${randomUUID()}.${kind.ext}`;
  await saveFile(path, body, kind.type);
  const ok = await db.update(`${mine(uid)}/${id}`, { certFile: { path, name, type: kind.type, size: body.length }, updatedAt: now() }).catch(async (e) => { await drop([path]); throw e; });
  if (!ok) { await drop([path]); return "gone"; }
  if (p.certFile) await drop([p.certFile.path]);
  return "ok";
}
export async function removeCertFile(uid: string, id: string) {
  const p = await getProduct(uid, id);
  if (!p?.certFile) return;
  await db.update(`${mine(uid)}/${id}`, { certFile: null, updatedAt: now() });
  await drop([p.certFile.path]);
}
export async function removeProduct(uid: string, id: string) {
  const p = await getProduct(uid, id);
  if (!p) return;
  await db.del(`${mine(uid)}/${id}`);
  await drop(paths(p));
}
const paths = (p: Product) => [...(p.certFile ? [p.certFile.path] : []), ...(p.pics ?? []).map((x) => x.path)];
/** 도매꾹 양식은 하나만 둔다. 새로 등록하면 앞의 파일을 지운다. */
export async function saveForm(u: User, form: Form, name: string, ext: string, body: Buffer) {
  const path = `forms/${u.id}/${randomUUID()}.${ext}`;
  await saveFile(path, body, "application/octet-stream");
  await db.update(`users/${u.id}`, { form: { ...form, path, name, ext } }).catch(async (e) => { await drop([path]); throw e; });
  if (u.form) await drop([u.form.path]);
}
export async function removeForm(u: User) { await db.update(`users/${u.id}`, { form: null }); if (u.form) await drop([u.form.path]); }
export const saveShop = (uid: string, s: Shop) => db.update(`users/${uid}`, { ...s });
/** 탈퇴: 인증서 파일, 상품, 가게 정보, 모든 기기의 로그인 기록을 지운다. 파일을 못 지우면 멈춰서 다시 할 수 있게 한다. */
export async function deleteAccount(uid: string) {
  const u = await db.get(`users/${uid}`) as User | null, key = await db.get(`users/${uid}/private/key`);
  await dropFiles([...(await listProducts(uid)).flatMap(paths), ...(u?.form ? [u.form.path] : []), ...(key ? [String(key.path)] : [])]);
  await db.delWhere("sessions", "uid", uid); await db.delTree(`users/${uid}`);
}
