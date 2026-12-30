import { createHash } from "node:crypto";
import { firstPrice, type Price } from "./calc";
import { db, type Row } from "./db";
import type { Detail } from "./wholesale-read";

export type Shop = { shop: string; alertDays: number; minMargin: number };
export type User = Shop & { id: string; name: string; provider: string };
export type Product = Price & { id: string; name: string; img: string; supplier: string; area: string; merge: boolean | "y" | "n" | "c"; createdAt: string; shipType?: string; photoOk?: boolean; minResale?: number; unit?: number };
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
  await db.create(path, { name: m.name, img: m.img, supplier: m.supplier, area: "", merge: m.merge, shipType: m.shipType, photoOk: m.photoOk, minResale: m.minResale, unit: m.unit, ...firstPrice(m.supply, m.ship, m.minResale), createdAt: now() });
  return true;
}
export const savePrice = async (uid: string, id: string, p: Price) => isProductId(id) && db.update(`${mine(uid)}/${id}`, { ...p, updatedAt: now() });
export async function removeProduct(uid: string, id: string) { if (isProductId(id)) await db.del(`${mine(uid)}/${id}`); }
export const saveShop = (uid: string, s: Shop) => db.update(`users/${uid}`, { ...s });
/** 탈퇴: 상품, 가게 정보, 모든 기기의 로그인 기록을 지운다. */
export async function deleteAccount(uid: string) { await db.delWhere("sessions", "uid", uid); await db.delTree(`users/${uid}`); }
