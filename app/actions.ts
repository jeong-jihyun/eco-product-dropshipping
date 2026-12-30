"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { readNumber, readPrice, type Key } from "@/lib/calc";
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
