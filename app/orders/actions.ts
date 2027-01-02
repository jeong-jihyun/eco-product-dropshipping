"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Result } from "@/app/actions";
import { filesReady } from "@/lib/files";
import { isFill, MARKETS, type Form, type Line, type Market } from "@/lib/order";
import * as orders from "@/lib/orders";
import { requireUser } from "@/lib/session";
import { isProductId, removeForm, saveForm } from "@/lib/store";
const str = (f: FormData, k: string) => String(f.get(k) ?? ""), ids = (f: FormData) => str(f, "ids").split(",").filter(orders.isOrderId).slice(0, 1000);
const FAIL = "저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오.", log = (n: string, e: unknown) => console.error(n, e instanceof Error ? e.message.slice(0, 200) : "");
const text = (v: unknown, n: number) => typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n) : "";
/** 화면에서 읽은 줄을 그대로 믿지 않고 모양과 길이를 다시 본다. */
function readLine(v: unknown): Line | null {
  const l = v as Line, w = l?.who, qty = Number(l?.qty), pay = l?.pay == null ? null : Number(l.pay); if (!w) return null;
  const o: Line = { no: text(l.no, 60), line: text(l.line, 400), title: text(l.title, 300), option: text(l.option, 300), code: text(l.code, 60), qty, pay: pay !== null && Number.isFinite(pay) && pay >= 0 && pay < 1e10 ? Math.round(pay) : null, date: text(l.date, 40), who: { name: text(w.name, 60), tel: text(w.tel, 30), tel2: text(w.tel2, 30), zip: text(w.zip, 10), addr: text(w.addr, 300), msg: text(w.msg, 300) } };
  return o.no && o.line && o.title && o.who.name && o.who.tel && o.who.addr && Number.isInteger(qty) && qty > 0 && qty <= 9999 ? o : null;
}
export async function importOrders(market: Market, raw: string): Promise<{ added: number; old: number } | { error: string }> {
  const u = await requireUser("/orders/upload");
  if (!(market in MARKETS) || typeof raw !== "string" || raw.length > 3e6) return { error: "파일을 읽지 못했습니다. 다시 올려 주십시오." };
  let list: unknown; try { list = JSON.parse(raw); } catch { list = null; }
  const lines = Array.isArray(list) ? list.map(readLine) : [];
  if (!lines.length || lines.some((x) => !x)) return { error: "읽지 못한 줄이 있습니다. 파일을 다시 올려 주십시오." };
  if (lines.length > orders.MAX_NEW) return { error: `한 번에 ${orders.MAX_NEW}줄까지 올릴 수 있습니다. 기간을 나누어 내려받아 주십시오.` };
  if (!filesReady()) return { error: "고객 정보를 잠글 보관함을 준비하고 있습니다. 잠시 뒤에 다시 해 주십시오." };
  try { const r = await orders.addOrders(u.id, market, lines as Line[]); if (r === "full") return { error: `발주하지 않은 주문은 ${orders.MAX_NEW}줄까지 둘 수 있습니다. 먼저 발주를 마쳐 주십시오.` }; revalidatePath("/", "layout"); return r; } catch (e) { log("importOrders", e); return { error: FAIL }; }
}
export async function linkOrder(_: Result, f: FormData): Promise<Result> {
  const u = await requireUser("/orders/check"), pid = str(f, "pid"), per = Number(str(f, "per") || 1);
  if (!isProductId(pid)) return { error: "상품을 골라 주십시오." };
  if (!Number.isInteger(per) || per < 1 || per > 999) return { error: "개수를 1부터 999 사이의 숫자로 넣어 주십시오." };
  try { if (!(await orders.linkOrders(u.id, str(f, "id"), pid, per))) return { error: "주문이나 상품을 찾지 못했습니다. 새로고침해 주십시오." }; } catch (e) { log("linkOrder", e); return { error: FAIL }; }
  revalidatePath("/", "layout"); return { ok: "연결했습니다" };
}
const act = (next: string, name: string, go: (uid: string, f: FormData) => Promise<unknown>) => async (f: FormData) => { const u = await requireUser(next); try { await go(u.id, f); } catch (e) { log(name, e); redirect(`${next}?e=1`); } revalidatePath("/", "layout"); };
export async function unlinkOrder(f: FormData) { await act("/orders/check", "unlink", (u, f) => orders.unlinkOrders(u, str(f, "id")))(f); }
export async function dropOrder(f: FormData) { const to = str(f, "to") === "check" ? "/orders/check" : "/orders"; await act(to, "drop", (u, f) => orders.dropOrders(u, ids(f)))(f); redirect(to); }
export async function splitOrder(f: FormData) { await act("/orders/pack", "split", (u, f) => orders.splitOrders(u, ids(f), str(f, "on") === "1"))(f); }
export async function sendOrders(f: FormData) {
  let n = 0;
  await act("/orders/sheet", "send", async (u, f) => { n = await orders.markSent(u, str(f, "boxes").slice(0, 60000).split(";").map((b) => b.split(",").filter(orders.isOrderId)).filter((b) => b.length)); })(f);
  redirect(n ? `/orders?sent=${n}` : "/orders/sheet?e=1");
}
export async function startPractice() {
  let ok = false; await act("/orders/practice", "practice", async (u) => { ok = await orders.startDemo(u); })(new FormData());
  redirect(ok ? "/orders/check" : "/orders/practice?e=1");
}
export async function stopPractice() { await act("/orders", "stopPractice", (u) => orders.stopDemo(u))(new FormData()); redirect("/orders?clean=1"); }
export async function unsendOrders(f: FormData) { await act("/orders", "unsend", (u, f) => orders.unsend(u, ids(f)))(f); redirect("/orders?back=1"); }
export async function wipeOrders(f: FormData) { await act("/orders", "wipe", (u, f) => orders.wipe(u, str(f, "all") ? undefined : ids(f)))(f); redirect("/orders?wiped=1"); }
export async function putForm(f: FormData): Promise<Result> {
  const u = await requireUser("/orders/sheet"), file = f.get("file"); let form: Form;
  try { const j = JSON.parse(str(f, "form")); form = { sheet: text(j.sheet, 80), head: Number(j.head), start: Number(j.start), names: (j.names as unknown[]).slice(0, 150).map((x) => text(x, 80)), cols: (j.cols as unknown[]).slice(0, 150).map((x) => text(x, 61)) }; } catch { return { error: "양식을 읽지 못했습니다." }; }
  if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024) return { error: "2MB보다 작은 엑셀 양식을 골라 주십시오." };
  const has = (k: string) => form.cols.includes(k);
  if (!form.cols.every(isFill) || ![form.head, form.start].every((x) => Number.isInteger(x) && x >= 0 && x < 100) || form.start <= form.head) return { error: "채울 내용을 다시 골라 주십시오." };
  if (!has("item") || !has("qty") || !has("name") || !has("addr")) return { error: "도매꾹 상품번호, 수량, 받는 사람, 주소를 넣을 열을 모두 골라 주십시오." };
  const ext = /\.(xlsx|xls|csv)$/i.exec(file.name)?.[1].toLowerCase() ?? "xlsx";
  try { await saveForm(u, form, text(file.name, 100), ext, Buffer.from(await file.arrayBuffer())); } catch (e) { log("putForm", e); return { error: FAIL }; }
  revalidatePath("/orders", "layout"); return { ok: "양식을 등록했습니다" };
}
export async function dropForm() { const u = await requireUser("/orders/sheet"); await removeForm(u); revalidatePath("/orders", "layout"); }
