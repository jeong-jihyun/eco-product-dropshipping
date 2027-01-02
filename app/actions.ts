"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readNumber, readPrice, type Key } from "@/lib/calc";
import { check, keep, MAX_TEXT, type Claim } from "@/lib/claim";
import { cutDoc, docText, MAX_DOC, readDoc, textDoc } from "@/lib/page";
import { isDay, MAX_FILE, sniff, type Cert } from "@/lib/cert";
import { labelReady, lookLabel } from "@/lib/ecolabel";
import type { Label } from "@/lib/ecolabel-read";
import { filesReady } from "@/lib/files";
import { endSession, requireUser } from "@/lib/session";
import * as store from "@/lib/store";
import { detail, isWholesaleId } from "@/lib/wholesale";

export type Result = { ok?: string; did?: "on" | "off"; error?: string; errors?: Partial<Record<string, string>> };
const FAIL = "저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오.";
const str = (f: FormData, k: string) => String(f.get(k) ?? "");

export async function addProduct(f: FormData) {
  const id = str(f, "id"), u = await requireUser("/find");
  if (!isWholesaleId(id)) redirect("/find");
  let to = `/goods/${id}?new=1`;
  try {
    const m = await detail(id);
    if (!m || !m.selling) to = "/find?e=gone";
    else if (!(await store.addProduct(u.id, m))) to = "/find?e=full";
  } catch (e) { console.error("addProduct", e instanceof Error ? e.message : e); to = "/find?e=busy"; }
  revalidatePath("/", "layout");
  redirect(to);
}
export async function savePrice(_: Result, f: FormData): Promise<Result> {
  const id = str(f, "id"), u = await requireUser(store.isProductId(id) ? `/goods/${id}` : "/goods"), r = readPrice((k) => f.get(k));
  if (!r.price) return { errors: r.errors as Partial<Record<Key, string>> };
  try { if (!(await store.savePrice(u, id, r.price))) return { error: "이 상품을 찾지 못했습니다. 상품 목록에서 다시 열어 주십시오." }; } catch (e) { console.error("savePrice", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "가격을 저장했습니다" };
}
export async function removeProduct(f: FormData) {
  const u = await requireUser("/goods");
  await store.removeProduct(u.id, str(f, "id"));
  revalidatePath("/", "layout");
  redirect("/goods");
}
const GONE = "이 상품을 찾지 못했습니다. 상품 목록에서 다시 열어 주십시오.";
export type Look = { q?: string; items?: Label[]; total?: number; error?: string };
const backTo = (f: FormData) => { const id = str(f, "id"); return store.isProductId(id) ? `/goods/${id}` : "/goods"; };
async function putCert(f: FormData, cert: Cert | null): Promise<Result> {
  const u = await requireUser(backTo(f));
  try { if (!(await store.saveCert(u, str(f, "id"), cert))) return { error: GONE }; } catch (e) { console.error("saveCert", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "저장했습니다" };
}
export async function lookCert(_: Look, f: FormData): Promise<Look> {
  await requireUser(backTo(f));
  const q = str(f, "q").trim().replace(/\s+/g, " ").slice(0, 60);
  if (q.length < 2) return { q, error: "인증번호나 제품 이름을 두 글자 이상 넣어 주십시오." };
  if (!labelReady()) return { q, error: "환경표지 조회를 준비하고 있습니다. 지금은 아래 '인증서 보고 직접 적기'를 써 주십시오." };
  try { return { q, ...(await lookLabel(q)) }; } catch (e) { console.error("lookCert", e instanceof Error ? e.message : e); return { q, error: "환경표지 정보를 불러오지 못했습니다. 잠시 뒤에 다시 찾거나 직접 적어 주십시오." }; }
}
const fromLabel = (m: Label): Cert => ({ mode: "ok", by: "api", ...m, endBy: "api", checkedAt: new Date().toISOString() });
/** 고른 제품은 화면 값을 믿지 않고 다시 조회해 저장한다. */
export async function pickCert(_: Result, f: FormData): Promise<Result> {
  await requireUser(backTo(f));
  try {
    const m = (await lookLabel(str(f, "q"))).items.find((x) => x.key === str(f, "key") && x.model === str(f, "model"));
    return m ? await putCert(f, fromLabel(m)) : { error: "고른 제품을 다시 찾지 못했습니다. 번호를 다시 조회해 주십시오." };
  } catch (e) { console.error("pickCert", e instanceof Error ? e.message : e); return { error: FAIL }; }
}
export async function recheckCert(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f)), c = (await store.getProduct(u.id, str(f, "id")))?.cert;
  if (!c || c.by !== "api" || !c.no) return { error: GONE };
  try {
    const m = (await lookLabel(c.no)).items.find((x) => x.key === c.key && x.model === c.model);
    if (!m) return { error: "이 번호가 지금은 조회되지 않습니다. 공급사에 인증이 유효한지 물어보십시오." };
    const r = await putCert(f, { ...fromLabel(m), ...(!m.end && c.endBy === "me" ? { end: c.end, endBy: "me" as const } : {}) });
    return r.ok ? { ok: "다시 조회했습니다" } : r;
  } catch (e) { console.error("recheckCert", e instanceof Error ? e.message : e); return { error: "환경표지 정보를 불러오지 못했습니다. 잠시 뒤에 다시 눌러 주십시오." }; }
}
export async function markCert(_: Result, f: FormData): Promise<Result> {
  const m = str(f, "mode");
  return putCert(f, m === "none" ? { mode: "none" } : m === "diff" ? { mode: "diff", no: str(f, "q").slice(0, 60) } : null);
}
export async function writeCert(_: Result, f: FormData): Promise<Result> {
  const v = (k: string, n: number) => str(f, k).trim().slice(0, n), errors: Record<string, string> = {}, no = v("no", 60), name = v("name", 100), end = v("end", 10);
  if (!no) errors.no = "인증번호를 넣어 주십시오.";
  if (!name) errors.name = "인증서에 적힌 제품 이름을 넣어 주십시오.";
  if (!isDay(end)) errors.end = "종료일을 골라 주십시오.";
  if (Object.keys(errors).length) return { errors };
  return putCert(f, { mode: "ok", by: "me", no, name, company: v("company", 100), end, endBy: "me", checkedAt: new Date().toISOString() });
}
export async function writeEnd(_: Result, f: FormData): Promise<Result> {
  const end = str(f, "end"), u = await requireUser(backTo(f)), c = (await store.getProduct(u.id, str(f, "id")))?.cert;
  if (!isDay(end)) return { errors: { end: "종료일을 골라 주십시오." } };
  return c?.mode === "ok" ? putCert(f, { ...c, end, endBy: "me" }) : { error: GONE };
}
export async function uploadCert(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f)), id = str(f, "id"), file = f.get("file");
  if (!(file instanceof File) || !file.size) return { error: "파일을 골라 주십시오." };
  if (file.size > MAX_FILE) return { error: "파일이 4MB보다 큽니다. 더 작은 파일로 올려 주십시오." };
  if (!filesReady()) return { error: "인증서 보관함을 준비하고 있습니다." };
  const body = Buffer.from(await file.arrayBuffer()), kind = sniff(body);
  if (!kind) return { error: "PDF나 사진(JPG, PNG, WEBP)만 올릴 수 있습니다." };
  try {
    const r = await store.saveCertFile(u.id, id, body, kind, file.name.replace(/[\u0000-\u001f/\\]/g, "").slice(-80) || `인증서.${kind.ext}`);
    if (r !== "ok") return { error: r === "gone" ? GONE : "인증서 보관 공간 50MB를 다 썼습니다. 쓰지 않는 인증서를 지워 주십시오." };
  } catch (e) { console.error("uploadCert", e instanceof Error ? e.message : e); return { error: "파일을 올리지 못했습니다. 잠시 뒤에 다시 올려 주십시오." }; }
  revalidatePath("/", "layout");
  return { ok: "인증서를 보관했습니다" };
}
export async function dropCertFile(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f));
  try { await store.removeCertFile(u.id, str(f, "id")); } catch (e) { console.error("dropCertFile", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "파일을 지웠습니다" };
}
async function putClaim(f: FormData, make: (old: Claim | null, p: store.Product) => Omit<Claim, "checkedAt"> | string, ok: string): Promise<Result> {
  const u = await requireUser(backTo(f)), id = str(f, "id");
  try {
    const p = await store.getProduct(u.id, id), next = p && make(p.claim ?? null, p);
    if (!next) return { error: GONE };
    if (typeof next === "string") return { error: next };
    if (!(await store.saveClaim(u, id, p.claim, next))) return { error: GONE };
  } catch (e) { console.error("saveClaim", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok };
}
export async function checkClaim(_: Result, f: FormData): Promise<Result> {
  const raw = str(f, "doc"), doc = readDoc(raw, str(f, "id")), text = doc ? docText(doc) : "";
  if (!doc) return { error: raw.length > MAX_DOC ? "내용이 너무 많습니다. 글이나 사진을 줄여 주십시오." : "내용을 읽지 못했습니다. 새로고침하고 다시 해 주십시오." };
  if (!text) return { error: "판매처에 올릴 글을 넣어 주십시오." };
  if (text.length > MAX_TEXT) return { error: `글이 너무 깁니다. ${MAX_TEXT.toLocaleString("ko-KR")}자까지 넣을 수 있습니다.` };
  return putClaim(f, (old, p) => isWholesaleId(p.id) && !p.photoOk && JSON.stringify(doc).includes("/api/shot/") ? "공급사가 사진 사용을 허용하지 않은 상품입니다. 공급사 사진을 지우고 다시 저장해 주십시오." : ({ text, doc: JSON.stringify(doc), proofs: keep(text, old?.proofs ?? []) }), "글을 저장하고 점검했습니다");
}
const MOVED = "글이 그사이 바뀌었습니다. 새로고침하고 다시 해 주십시오.";
export async function proveClaim(_: Result, f: FormData): Promise<Result> {
  const word = str(f, "word"), sentence = str(f, "sentence"), off = str(f, "off") === "1", doc = str(f, "doc").trim().replace(/\s+/g, " ").slice(0, 100);
  if (!off && doc.length < 2) return { error: "자료 이름이나 문서번호를 두 글자 이상 넣어 주십시오." };
  return putClaim(f, (old) => !old || !check(old.text).some((h) => h.word === word && h.sentence === sentence) ? MOVED
    : { text: old.text, doc: old.doc, proofs: keep(old.text, [...old.proofs.filter((p) => p.word !== word || p.sentence !== sentence), ...(off ? [] : [{ word, sentence, doc }])]) }, off ? "근거를 지웠습니다" : "근거를 저장했습니다");
}
export async function cutClaim(_: Result, f: FormData): Promise<Result> {
  const sentence = str(f, "sentence");
  return putClaim(f, (old) => {
    const doc = old && cutDoc(old.doc ? readDoc(old.doc, str(f, "id")) ?? textDoc(old.text) : textDoc(old.text), sentence), text = doc ? docText(doc) : "";
    if (!old || text === old.text) return MOVED;
    return text ? { text, doc: JSON.stringify(doc), proofs: keep(text, old.proofs) } : "마지막 문장이라 지울 수 없습니다. 위에서 글을 고치고 다시 점검해 주십시오.";
  }, "문장을 지웠습니다");
}
/** 편집기에서 올리는 사진. 화면을 새로 그리지 않아 쓰던 글이 그대로 남는다. */
export async function uploadPic(f: FormData): Promise<{ src: string } | { error: string }> {
  const u = await requireUser(backTo(f)), id = str(f, "id"), file = f.get("file");
  if (!(file instanceof File) || !file.size) return { error: "사진을 골라 주십시오." };
  if (file.size > MAX_FILE) return { error: "사진이 4MB보다 큽니다. 더 작은 사진으로 올려 주십시오." };
  if (!filesReady()) return { error: "사진 보관함을 준비하고 있습니다." };
  const body = Buffer.from(await file.arrayBuffer()), kind = sniff(body);
  if (!kind || kind.ext === "pdf") return { error: "JPG, PNG, WEBP 사진만 올릴 수 있습니다." };
  try {
    const r = await store.savePic(u.id, id, body, kind);
    return typeof r === "object" ? { src: `/api/pic/${id}/${r.pic}` } : { error: r === "gone" ? GONE : r === "many" ? `사진은 상품마다 ${store.MAX_PICS}장까지 올릴 수 있습니다.` : "보관 공간 50MB를 다 썼습니다. 쓰지 않는 상품이나 인증서를 지워 주십시오." };
  } catch (e) { console.error("uploadPic", e instanceof Error ? e.message : e); return { error: "사진을 올리지 못했습니다. 잠시 뒤에 다시 올려 주십시오." }; }
}
export async function refreshInfo(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f)), id = str(f, "id");
  try {
    const [p, d] = await Promise.all([store.getProduct(u.id, id), detail(id)]);
    if (!p) return { error: GONE };
    if (!d) return { error: "도매매에서 이 상품을 찾지 못했습니다." };
    await store.saveInfo(u.id, p, d.info);
  } catch (e) { console.error("refreshInfo", e instanceof Error ? e.message : e); return { error: "도매매에서 제품 정보를 받지 못했습니다. 잠시 뒤에 다시 해 주십시오." }; }
  revalidatePath("/", "layout");
  return { ok: "제품 정보를 다시 가져왔습니다" };
}
export async function approveSale(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f));
  try {
    const r = await store.approve(u, str(f, "id"), str(f, "seen"));
    revalidatePath("/", "layout");
    return r === "ok" ? { ok: "판매를 승인했습니다", did: "on" } : { error: r === "gone" ? GONE : r === "changed" ? "그사이 내용이 바뀌었습니다. 위 내용을 다시 보고 승인해 주십시오." : "아직 확인하지 않은 것이 있습니다." };
  } catch (e) { console.error("approveSale", e); return { error: FAIL }; }
}
export async function stopSale(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f));
  try { if (!(await store.stopSale(u, str(f, "id")))) return { error: GONE }; } catch (e) { console.error("stopSale", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "승인을 멈췄습니다. 판매처에 올린 글은 판매처에서 직접 내려 주십시오.", did: "off" };
}
export async function listSale(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f));
  try {
    const r = await store.markListed(u, str(f, "id"));
    revalidatePath("/", "layout");
    return r === "ok" ? { ok: "저장했습니다" } : { error: r === "gone" ? GONE : "승인이 풀려 있습니다. 위 내용을 다시 보고 승인해 주십시오." };
  } catch (e) { console.error("listSale", e); return { error: FAIL }; }
}
export async function saveShop(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser("/my"), errors: Record<string, string> = {}, shop = str(f, "shop").trim();
  if (!shop || shop.length > 20) errors.shop = "가게 이름을 1자에서 20자로 넣어 주십시오.";
  const a = readNumber(f.get("alertDays"), "인증 만료 알림", 365, true, 1), m = readNumber(f.get("minMargin"), "최소 이익률", 80, true);
  if ("error" in a) errors.alertDays = a.error;
  if ("error" in m) errors.minMargin = m.error;
  if (!("n" in a) || !("n" in m) || errors.shop) return { errors };
  try { await store.saveShop(u.id, { shop, alertDays: a.n, minMargin: m.n }); } catch (e) { console.error("saveShop", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "저장했습니다" };
}
export async function logout() { await endSession(); revalidatePath("/", "layout"); redirect("/"); }
export async function leave(f: FormData) {
  const u = await requireUser("/my");
  if (f.get("agree") !== "on") redirect("/my/leave?e=1");
  await store.deleteAccount(u.id); await endSession();
  revalidatePath("/", "layout"); redirect("/?bye=1");
}
