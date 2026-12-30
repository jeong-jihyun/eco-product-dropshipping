/** 도매꾹 응답을 앱에서 쓰는 모양으로 바꾼다. 숫자가 글자로 오거나 수량별 단가("1+900|10+850")로 올 수 있다. */
type Raw = any; // 바깥 서비스의 응답
export type Item = { id: string; name: string; img: string; price: number; ship: number | null; unit: number; seller: string; bizOnly: boolean };
export type Detail = { id: string; name: string; img: string; supply: number; ship: number; shipType: string; supplier: string; merge: "y" | "n" | "c"; photoOk: boolean; minResale: number; unit: number; selling: boolean };
export function firstNumber(v: unknown): number | null {
  const s = String(v ?? "").split("|")[0].replace(/[,\s원]/g, ""), m = /^(?:\d+\+)?(\d+(?:\.\d+)?)/.exec(s);
  return m ? Math.round(Number(m[1])) : null;
}
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
export const cleanName = (v: unknown) => String(v ?? "").replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, k) => ENT[k]).replace(/\s+/g, " ").trim().slice(0, 120);
/** 사진은 도매꾹 서버의 https 주소만 쓴다. */
export function photo(v: unknown) { try { const u = new URL(String(v)); return u.hostname.endsWith(".domeggook.com") ? `https://${u.hostname}${u.pathname.replace(/^\/+/, "/")}${u.search}` : ""; } catch { return ""; } }
const yes = (v: unknown) => v === true || v === "true" || v === "Y" || v === "y";
export function toItem(r: Raw): Item | null {
  const price = firstNumber(r?.price), name = cleanName(r?.title), img = photo(r?.thumb);
  if (!/^\d{3,12}$/.test(String(r?.no)) || !price || !name || !img || yes(r.adultOnly)) return null;
  return { id: `d${r.no}`, name, img, price, ship: r.deli?.who === "S" ? 0 : firstNumber(r.deli?.fee), unit: Math.max(1, firstNumber(r.unitQty) ?? 1), seller: cleanName(r.nick || r.id).slice(0, 30), bizOnly: yes(r.comOnly) };
}
export function toDetail(d: Raw): Detail | null {
  const b = d?.basis, supply = firstNumber(d?.price?.supply) ?? firstNumber(d?.price?.dome), img = photo(d?.thumb?.largePng ?? d?.thumb?.large), name = cleanName(b?.title);
  if (!b?.no || !supply || !name) return null;
  const del = d.deli?.supply ?? d.deli?.dome ?? {}, shipType = cleanName(del.type || d.deli?.pay), free = /무료/.test(`${del.type ?? ""}${del.pay ?? d.deli?.pay ?? ""}`), m = String(d.deli?.merge?.enable ?? "n");
  return { id: `d${b.no}`, name, img, supply, ship: free ? 0 : firstNumber(del.fee) ?? firstNumber(del.tbl) ?? 0, shipType, supplier: cleanName(d.seller?.nick || d.seller?.id).slice(0, 30) || "공급사", merge: m === "y" || m === "c" ? m : "n", photoOk: yes(d.desc?.license?.usable), minResale: firstNumber(d.price?.resale?.minimum ?? d.price?.resale?.minumum) ?? 0, unit: Math.max(1, firstNumber(d.qty?.supplyUnit) ?? 1), selling: b.status === "판매중" && d.channel?.supply !== "false" && d.channel?.supply !== false };
}
/** 여러 검색 결과를 번갈아 놓는다. 같은 상품과 이름이 같은 상품은 한 번만, 한 판매자는 검색어마다 6개까지. */
export function mix(rows: Item[][]): Item[] {
  const ids = new Set<string>(), names = new Set<string>(), out: Item[] = [], left = rows.map((r) => { const n = new Map<string, number>(); return r.filter((x) => { const c = (n.get(x.seller) ?? 0) + 1; n.set(x.seller, c); return c <= 6; }); });
  for (let i = 0; left.some((r) => i < r.length); i++) for (const r of left) {
    const x = r[i], key = x && x.name.replace(/[^가-힣a-z0-9]/gi, "").toLowerCase();
    if (!x || ids.has(x.id) || names.has(key)) continue;
    ids.add(x.id); names.add(key); out.push(x);
  }
  return out;
}
