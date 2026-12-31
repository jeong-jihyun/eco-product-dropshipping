"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readNumber, readPrice, type Key } from "@/lib/calc";
import { isDay, MAX_FILE, sniff, type Cert } from "@/lib/cert";
import { labelReady, lookLabel } from "@/lib/ecolabel";
import type { Label } from "@/lib/ecolabel-read";
import { filesReady } from "@/lib/files";
import { endSession, requireUser } from "@/lib/session";
import * as store from "@/lib/store";
import { detail, isWholesaleId } from "@/lib/wholesale";

export type Result = { ok?: string; error?: string; errors?: Partial<Record<string, string>> };
const FAIL = "저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.";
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
  try { if (!(await store.savePrice(u.id, id, r.price))) return { error: "이 상품을 찾지 못했어요. 상품 목록에서 다시 열어 주세요." }; } catch (e) { console.error("savePrice", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "가격을 저장했어요" };
}
export async function removeProduct(f: FormData) {
  const u = await requireUser("/goods");
  await store.removeProduct(u.id, str(f, "id"));
  revalidatePath("/", "layout");
  redirect("/goods");
}
const GONE = "이 상품을 찾지 못했어요. 상품 목록에서 다시 열어 주세요.";
export type Look = { q?: string; items?: Label[]; total?: number; error?: string };
const backTo = (f: FormData) => { const id = str(f, "id"); return store.isProductId(id) ? `/goods/${id}` : "/goods"; };
async function putCert(f: FormData, cert: Cert | null): Promise<Result> {
  const u = await requireUser(backTo(f));
  try { if (!(await store.saveCert(u.id, str(f, "id"), cert))) return { error: GONE }; } catch (e) { console.error("saveCert", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "저장했어요" };
}
export async function lookCert(_: Look, f: FormData): Promise<Look> {
  await requireUser(backTo(f));
  const q = str(f, "q").trim().replace(/\s+/g, " ").slice(0, 60);
  if (q.length < 2) return { q, error: "인증번호나 제품 이름을 두 글자 이상 넣어 주세요." };
  if (!labelReady()) return { q, error: "환경표지 조회를 준비하고 있어요. 지금은 아래 '인증서 보고 직접 적기'를 써 주세요." };
  try { return { q, ...(await lookLabel(q)) }; } catch (e) { console.error("lookCert", e instanceof Error ? e.message : e); return { q, error: "환경표지 정보를 불러오지 못했어요. 잠시 뒤에 다시 찾거나 직접 적어 주세요." }; }
}
const fromLabel = (m: Label): Cert => ({ mode: "ok", by: "api", ...m, endBy: "api", checkedAt: new Date().toISOString() });
/** 고른 제품은 화면 값을 믿지 않고 다시 조회해 저장한다. */
export async function pickCert(_: Result, f: FormData): Promise<Result> {
  await requireUser(backTo(f));
  try {
    const m = (await lookLabel(str(f, "q"))).items.find((x) => x.key === str(f, "key") && x.model === str(f, "model"));
    return m ? await putCert(f, fromLabel(m)) : { error: "고른 제품을 다시 찾지 못했어요. 번호를 다시 조회해 주세요." };
  } catch (e) { console.error("pickCert", e instanceof Error ? e.message : e); return { error: FAIL }; }
}
export async function recheckCert(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f)), c = (await store.getProduct(u.id, str(f, "id")))?.cert;
  if (!c || c.by !== "api" || !c.no) return { error: GONE };
  try {
    const m = (await lookLabel(c.no)).items.find((x) => x.key === c.key && x.model === c.model);
    if (!m) return { error: "이 번호가 지금은 조회되지 않아요. 공급사에 인증이 유효한지 물어보세요." };
    const r = await putCert(f, { ...fromLabel(m), ...(!m.end && c.endBy === "me" ? { end: c.end, endBy: "me" as const } : {}) });
    return r.ok ? { ok: "다시 조회했어요" } : r;
  } catch (e) { console.error("recheckCert", e instanceof Error ? e.message : e); return { error: "환경표지 정보를 불러오지 못했어요. 잠시 뒤에 다시 눌러 주세요." }; }
}
export async function markCert(_: Result, f: FormData): Promise<Result> {
  const m = str(f, "mode");
  return putCert(f, m === "none" ? { mode: "none" } : m === "diff" ? { mode: "diff", no: str(f, "q").slice(0, 60) } : null);
}
export async function writeCert(_: Result, f: FormData): Promise<Result> {
  const v = (k: string, n: number) => str(f, k).trim().slice(0, n), errors: Record<string, string> = {}, no = v("no", 60), name = v("name", 100), end = v("end", 10);
  if (!no) errors.no = "인증번호를 넣어 주세요.";
  if (!name) errors.name = "인증서에 적힌 제품 이름을 넣어 주세요.";
  if (!isDay(end)) errors.end = "종료일을 골라 주세요.";
  if (Object.keys(errors).length) return { errors };
  return putCert(f, { mode: "ok", by: "me", no, name, company: v("company", 100), end, endBy: "me", checkedAt: new Date().toISOString() });
}
export async function writeEnd(_: Result, f: FormData): Promise<Result> {
  const end = str(f, "end"), u = await requireUser(backTo(f)), c = (await store.getProduct(u.id, str(f, "id")))?.cert;
  if (!isDay(end)) return { errors: { end: "종료일을 골라 주세요." } };
  return c?.mode === "ok" ? putCert(f, { ...c, end, endBy: "me" }) : { error: GONE };
}
export async function uploadCert(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f)), id = str(f, "id"), file = f.get("file");
  if (!(file instanceof File) || !file.size) return { error: "파일을 골라 주세요." };
  if (file.size > MAX_FILE) return { error: "파일이 4MB보다 커요. 더 작은 파일로 올려 주세요." };
  if (!filesReady()) return { error: "인증서 보관함을 준비하고 있어요." };
  const body = Buffer.from(await file.arrayBuffer()), kind = sniff(body);
  if (!kind) return { error: "PDF나 사진(JPG, PNG, WEBP)만 올릴 수 있어요." };
  try {
    const r = await store.saveCertFile(u.id, id, body, kind, file.name.replace(/[\u0000-\u001f/\\]/g, "").slice(-80) || `인증서.${kind.ext}`);
    if (r !== "ok") return { error: r === "gone" ? GONE : "인증서 보관 공간 50MB를 다 썼어요. 쓰지 않는 인증서를 지워 주세요." };
  } catch (e) { console.error("uploadCert", e instanceof Error ? e.message : e); return { error: "파일을 올리지 못했어요. 잠시 뒤에 다시 올려 주세요." }; }
  revalidatePath("/", "layout");
  return { ok: "인증서를 보관했어요" };
}
export async function dropCertFile(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser(backTo(f));
  try { await store.removeCertFile(u.id, str(f, "id")); } catch (e) { console.error("dropCertFile", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "파일을 지웠어요" };
}
export async function saveShop(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser("/my"), errors: Record<string, string> = {}, shop = str(f, "shop").trim();
  if (!shop || shop.length > 20) errors.shop = "가게 이름을 1자에서 20자로 넣어 주세요.";
  const a = readNumber(f.get("alertDays"), "인증 만료 알림", 365, true, 1), m = readNumber(f.get("minMargin"), "최소 이익률", 80, true);
  if ("error" in a) errors.alertDays = a.error;
  if ("error" in m) errors.minMargin = m.error;
  if (!("n" in a) || !("n" in m) || errors.shop) return { errors };
  try { await store.saveShop(u.id, { shop, alertDays: a.n, minMargin: m.n }); } catch (e) { console.error("saveShop", e); return { error: FAIL }; }
  revalidatePath("/", "layout");
  return { ok: "저장했어요" };
}
export async function logout() { await endSession(); revalidatePath("/", "layout"); redirect("/"); }
export async function leave(f: FormData) {
  const u = await requireUser("/my");
  if (f.get("agree") !== "on") redirect("/my/leave?e=1");
  await store.deleteAccount(u.id); await endSession();
  revalidatePath("/", "layout"); redirect("/?bye=1");
}
