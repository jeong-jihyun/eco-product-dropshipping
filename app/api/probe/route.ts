/** 임시: 도매꾹 응답 모양 확인용. 확인 뒤 지운다. */
export const dynamic = "force-dynamic";
const KEY = process.env.DOMEGGOOK_API_KEY?.trim() ?? "";
async function call(p: Record<string, string>) {
  const r = await fetch(`https://www.domeggook.com/ssl/api/?${new URLSearchParams({ aid: KEY, om: "json", ...p })}`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const t = (await r.text()).replaceAll(KEY || "\u0000", "***");
  try { return { status: r.status, json: JSON.parse(t) }; } catch { return { status: r.status, text: t.slice(0, 400) }; }
}
let memo: unknown;
export async function GET() {
  if (!KEY) return Response.json({ error: "no-key" });
  if (memo) return Response.json(memo);
  const words = ["고체샴푸", "대나무칫솔", "천연수세미", "친환경수세미", "밀랍랩", "에코백", "면장바구니", "설거지비누", "친환경세제", "생분해"], counts: Record<string, unknown> = {};
  let first: any = null;
  for (const kw of words) { const r: any = await call({ ver: "4.1", mode: "getItemList", market: "supply", kw, sz: "3", pg: "1", so: "se" }); const d = r.json?.domeggook ?? r.json; counts[kw] = d?.header?.numberOfItems ?? r; first ??= d?.list?.item?.length ? d : null; }
  const no = String(first?.list?.item?.[0]?.no ?? "");
  const v: any = no ? await call({ ver: "4.5", mode: "getItemView", no }) : null, d = v?.json?.domeggook ?? v?.json;
  if (d?.desc?.contents) d.desc.contents = "(생략)";
  if (d?.seller?.company) d.seller.company = Object.keys(d.seller.company);
  const view = JSON.stringify(d ?? v)?.slice(0, 9000);
  memo = { counts, header: first?.header, items: first?.list?.item?.slice(0, 2), view };
  return Response.json(memo);
}
