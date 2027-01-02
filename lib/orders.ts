import { createHash } from "node:crypto";
import { db } from "./db";
import { dropFiles } from "./files";
import { guess, norm, type Goods, type Line, type Market, type Order, type Who } from "./order";
import { keyOf, mark, seal, unseal } from "./secret";
import { listProducts, type Product } from "./store";
/** 주문 저장. 상품 한 줄이 문서 하나다. 손님 정보(enc)만 암호로 잠근다. */
type Snap = { name: string; img: string; supplier: string; supply: number; ship: number };
export type Saved = Order & { line: string; title: string; code: string; pay: number | null; date: string; state: "new" | "sent"; enc: string | null; at: string; sentAt?: string | null; box?: string | null; snap?: Snap | null };
export type Full = Saved & { who: Who | null };
export const MAX_NEW = 1000;
const coll = (uid: string) => `users/${uid}/orders`, links = (uid: string) => `users/${uid}/links`, now = () => new Date().toISOString();
const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 32), linkId = (m: Market, title: string, option: string) => sha(`${m}|${norm(title)}|${norm(option)}`);
export const isOrderId = (s: string) => /^[0-9a-f]{32}$/.test(s);
const same = (w: Who) => [w.name, w.tel, w.addr].map((x) => x.replace(/[\s\-,()]/g, "")).join("|");
const good = (p: Product): Goods => ({ id: p.id, name: p.name, supplier: p.supplier, supply: p.supply, ship: p.ship, merge: p.merge, unit: p.unit });
export const goodsMap = (list: Product[]) => new Map(list.map((p) => [p.id, good(p)]));
async function open(uid: string, rows: Saved[]): Promise<Full[]> {
  const key = rows.some((r) => r.enc) ? await keyOf(uid) : null;
  return rows.map((r) => ({ ...r, who: r.enc && key ? unseal<Who>(key, r.enc, `${uid}/${r.id}`) : null }));
}
/** 연습용 예시 주문. 시험용 파일(scripts/sample-orders.mjs)의 주문번호도 예시로 본다. */
export const isDemo = (o: { no: string }) => /^EX-\d{4}$/.test(o.no);
/** 연습 중에는 예시 주문만 다룬다. 실제 주문이 연습에 섞여 발주한 것으로 바뀌지 않게 한다. */
const focus = (l: Saved[]) => l.some(isDemo) ? l.filter(isDemo) : l;
/** 아직 발주하지 않은 주문. 판매처 주문번호 차례로 둔다. */
export async function waiting(uid: string): Promise<Full[]> { return open(uid, focus((await db.find(coll(uid), "state", "new", MAX_NEW)) as unknown as Saved[]).sort((a, b) => a.at.localeCompare(b.at) || a.no.localeCompare(b.no) || a.line.localeCompare(b.line))); }
export const waitingCount = async (uid: string) => (await db.find(coll(uid), "state", "new", MAX_NEW)).length;
export async function sent(uid: string, max = 500): Promise<Full[]> { return open(uid, ((await db.recent(coll(uid), "sentAt", max)) as unknown as Saved[]).filter((x) => x.state === "sent")); }
export async function addOrders(uid: string, market: Market, lines: Line[]): Promise<{ added: number; old: number } | "full"> {
  const byId = new Map(lines.map((l) => [sha(`${market}|${l.no}|${l.line}`), l])), ids = [...byId.keys()], have = new Set((await db.some(coll(uid), ids)).map((x) => x.id)), fresh = ids.filter((x) => !have.has(x));
  if (!fresh.length) return { added: 0, old: ids.length };
  if (fresh.length + await waitingCount(uid) > MAX_NEW) return "full";
  const key = (await keyOf(uid, true))!, goods = (await listProducts(uid)).map(good), known = new Map((await db.some(links(uid), [...new Set(fresh.map((x) => { const l = byId.get(x)!; return linkId(market, l.title, l.option); }))])).map((x) => [x.id, x as unknown as { pid: string; per: number }])), at = now();
  await db.many(coll(uid), fresh.map((id) => { const l = byId.get(id)!, g = guess(l, goods, known.get(linkId(market, l.title, l.option))); return { id, set: { market, no: l.no, line: l.line, title: l.title, option: l.option, code: l.code, qty: l.qty, pay: l.pay, date: l.date, pid: g?.pid ?? null, per: g?.per ?? 1, state: "new", split: false, gid: mark(key, same(l.who)), enc: seal(key, l.who, `${uid}/${id}`), at } }; }));
  return { added: fresh.length, old: have.size };
}
/** 같은 판매처의 같은 상품과 옵션을 모두 잇고, 다음 파일을 위해 기억한다. */
export async function linkOrders(uid: string, id: string, pid: string, per: number): Promise<boolean> {
  const [list, goods] = await Promise.all([db.find(coll(uid), "state", "new", MAX_NEW), listProducts(uid)]), all = list as unknown as Saved[], me = all.find((x) => x.id === id);
  if (!me || !goods.some((g) => g.id === pid)) return false;
  const k = linkId(me.market, me.title, me.option);
  await db.many(links(uid), [{ id: k, set: { pid, per, at: now() } }]);
  await db.many(coll(uid), all.filter((x) => linkId(x.market, x.title, x.option) === k).map((x) => ({ id: x.id, patch: { pid, per } })));
  return true;
}
const mineOf = async (uid: string, ids: string[]) => (await db.some(coll(uid), [...new Set(ids.filter(isOrderId))].slice(0, MAX_NEW))) as unknown as Saved[];
export async function unlinkOrders(uid: string, id: string) {
  const all = (await db.find(coll(uid), "state", "new", MAX_NEW)) as unknown as Saved[], me = all.find((x) => x.id === id); if (!me) return;
  const k = linkId(me.market, me.title, me.option);
  await db.del(`${links(uid)}/${k}`); await db.many(coll(uid), all.filter((x) => linkId(x.market, x.title, x.option) === k).map((x) => ({ id: x.id, patch: { pid: null, per: 1 } })));
}
export async function splitOrders(uid: string, ids: string[], split: boolean) { await db.many(coll(uid), (await mineOf(uid, ids)).filter((x) => x.state === "new").map((x) => ({ id: x.id, patch: { split } }))); }
export async function dropOrders(uid: string, ids: string[]) { await db.many(coll(uid), (await mineOf(uid, ids)).map((x) => ({ id: x.id, del: true as const }))); }
/** 화면에서 본 줄만 발주한 것으로 바꾼다. 그때의 상품 이름과 공급가를 함께 남긴다. */
export async function markSent(uid: string, boxes: string[][]): Promise<number> {
  const list = new Map((await mineOf(uid, boxes.flat())).map((x) => [x.id, x])), goods = new Map((await listProducts(uid)).map((p) => [p.id, p])), at = now(), ops = boxes.flatMap((b) => { const box = sha(`${at}|${b[0]}`).slice(0, 16); return b.flatMap((id) => { const o = list.get(id), g = o?.state === "new" && o.pid ? goods.get(o.pid) : undefined; return g ? [{ id, patch: { state: "sent", sentAt: at, box, snap: { name: g.name, img: g.img, supplier: g.supplier, supply: g.supply, ship: g.ship } } }] : []; }); });
  await db.many(coll(uid), ops); return ops.length;
}
export async function unsend(uid: string, ids: string[]) { await db.many(coll(uid), (await mineOf(uid, ids)).filter((x) => x.state === "sent" && x.enc).map((x) => ({ id: x.id, patch: { state: "new", sentAt: null, box: null, snap: null } }))); }
/** 이름, 전화번호, 주소, 배송 메시지를 지운다. 주문번호와 상품, 금액은 남는다. ids가 없으면 발주한 주문 모두. */
export async function wipe(uid: string, ids?: string[]) { const rows = (ids ? await mineOf(uid, ids) : (await db.find(coll(uid), "state", "sent", 5000)) as unknown as Saved[]).filter((x) => x.state === "sent" && x.enc); await db.many(coll(uid), rows.map((x) => ({ id: x.id, patch: { enc: null, gid: null } }))); return rows.length; }
const DEMO = ["우리 가게 설거지 세트 (예시)", "색상: 아이보리"] as const;
/** 첫 줄은 내 상품과 이름이 같아 저절로 연결되고, 둘째 상품은 직접 연결해 보게 한다. */
export async function startDemo(uid: string): Promise<boolean> {
  const g = (await listProducts(uid))[0]; if (!g) return false;
  await stopDemo(uid);
  const a: Who = { name: "김하늘 (예시)", tel: "010-0000-1111", tel2: "", zip: "00000", addr: "예시시 예시구 나무로 1, 101호", msg: "문 앞에 놓아 주십시오" }, b: Who = { ...a, name: "박도윤 (예시)", tel: "010-0000-2222", addr: "예시시 예시구 바다로 2" }, l = (no: string, line: string, title: string, option: string, qty: number, who: Who): Line => ({ no, line, title, option, code: title === g.name ? g.id : "", qty, pay: 9900 * qty, date: "", who });
  const r = await addOrders(uid, "smart", [l("EX-1001", "1", g.name, "", 2, a), l("EX-1001", "2", ...DEMO, 1, a), l("EX-1002", "3", ...DEMO, 1, b)]);
  return r !== "full";
}
export async function stopDemo(uid: string) {
  const rows = [...await db.find(coll(uid), "state", "new", MAX_NEW), ...await db.find(coll(uid), "state", "sent", 5000)] as unknown as Saved[], demo = rows.filter(isDemo), names = new Set((await listProducts(uid)).map((g) => norm(g.name)));
  /** 예시 상품 이름으로 기억한 연결도 지운다. 내 상품과 이름이 같은 것은 실제로 쓰던 연결일 수 있어 둔다. */
  await db.many(links(uid), [...new Set([linkId("smart", ...DEMO), ...demo.filter((x) => !names.has(norm(x.title))).map((x) => linkId(x.market, x.title, x.option))])].map((id) => ({ id, del: true as const })));
  await db.many(coll(uid), demo.map((x) => ({ id: x.id, del: true as const })));
}
/** 실제 저장소에서 잠그기, 쓰기, 찾기, 고치기, 지우기가 되는지 지어낸 주문 하나로 본다. 끝나면 모두 지운다. */
export async function checkOrders(): Promise<string> {
  const uid = `check_${Date.now().toString(36)}`, who: Who = { name: "점검", tel: "010-0000-0000", tel2: "", zip: "00000", addr: "점검", msg: "" }; let at = "저장";
  try {
    const line: Line = { no: "1", line: "1", title: "점검", option: "", code: "", qty: 1, pay: null, date: "", who }, r = await addOrders(uid, "etc", [line, { ...line, line: "2" }]), again = await addOrders(uid, "etc", [line]);
    if (r === "full" || again === "full" || r.added !== 2 || again.old !== 1) return "중복 확인 오류";
    at = "열기"; const w = await waiting(uid); if (w.length !== 2 || w.some((x) => x.who?.name !== "점검" || x.gid !== w[0].gid)) return "열기 오류";
    at = "고치기"; await splitOrders(uid, [w[0].id], true); await db.many(coll(uid), w.map((x) => ({ id: x.id, patch: { state: "sent", sentAt: now() } }))); if ((await sent(uid)).length !== 2 || await waitingCount(uid)) return "고치기 오류";
    at = "지우기"; if (await wipe(uid) !== 2 || (await sent(uid)).some((x) => x.enc || x.who)) return "지우기 오류"; return "ok";
  } catch (e) { console.error("checkOrders", at, e instanceof Error ? e.message.slice(0, 300) : ""); return `${at} 오류`; }
  finally { const k = await db.get(`users/${uid}/private/key`).catch(() => null); await Promise.allSettled([db.delTree(`users/${uid}`), k ? dropFiles([String(k.path)]) : null]); }
}
