import { unstable_cache } from "next/cache";
import { readInfo, type Info } from "./info";
import { mix, toDetail, toItem, type Detail as Basic, type Item } from "./wholesale-read";
export type Detail = Basic & { info: Info };
export type { Item };

/** 도매매(배송대행) 상품 조회. 공개 API만 쓴다. 한도: 1분 180회, 하루 15,000회. */
export const wholesaleReady = () => !!process.env.DOMEGGOOK_API_KEY;
export class Busy extends Error {}
let minute = 0, used = 0;
async function call(p: Record<string, string>) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) { minute = now; used = 0; }
  if (++used > 90) throw new Busy("호출이 몰림");
  const r = await fetch(`https://www.domeggook.com/ssl/api/?${new URLSearchParams({ aid: process.env.DOMEGGOOK_API_KEY!.trim(), om: "json", ...p })}`, { cache: "no-store", signal: AbortSignal.timeout(9000) });
  if (r.status === 429) throw new Busy("한도 초과");
  const j = await r.json(), d = j?.domeggook ?? j;
  if (d?.errors || d?.error) throw new Error(`도매꾹 ${d.errors?.code ?? ""} ${d.errors?.message ?? ""}`.slice(0, 120));
  return d;
}
type Found = { items: Item[]; total: number };
const list = unstable_cache(async (kw: string, size: number, page: number): Promise<Found> => {
  const d = await call({ ver: "4.1", mode: "getItemList", market: "supply", kw, sz: String(size), pg: String(page), so: "se" });
  if (!d?.header) throw new Error("도매꾹 목록 형식이 다름");
  const raw = d.list?.item ?? [];
  return { items: (Array.isArray(raw) ? raw : [raw]).map(toItem).filter((x): x is Item => !!x), total: Number(d.header.numberOfItems) || 0 };
}, ["domeme-list-1"], { revalidate: 6 * 3600 });
const view = unstable_cache(async (no: string): Promise<Detail | null> => { const raw = await call({ ver: "4.5", mode: "getItemView", no }), d = toDetail(raw); return d && { ...d, info: readInfo(raw) }; }, ["domeme-view-2"], { revalidate: 1800 });

export const CATS = [
  { name: "욕실", img: "t-bath", tone: "mint", words: ["고체샴푸", "대나무칫솔", "샴푸바", "삼베타월"] },
  { name: "주방", img: "t-kitchen", tone: "sun", words: ["밀랍랩", "실리콘랩", "생분해봉투", "스텐빨대"] },
  { name: "설거지", img: "t-dish", tone: "rose", words: ["천연수세미", "설거지비누", "삼베수세미"] },
  { name: "장보기", img: "t-bag", tone: "lav", words: ["면장바구니", "에코백", "네트백"] },
];
export const PAGE = 24;
/** 분류 진열: 검색어마다 40건씩 받아 고루 섞는다. 분류가 없으면 네 분류를 모두 섞는다. */
export async function shelf(cat = "", page = 1): Promise<Found> {
  const words = CATS.filter((c) => !cat || c.name === cat), rows = await Promise.allSettled(words.flatMap((c) => c.words).map((w) => list(w, 40, 1)));
  const ok = rows.flatMap((r) => r.status === "fulfilled" ? [r.value.items] : []);
  if (!ok.length) throw (rows[0] as PromiseRejectedResult).reason;
  const all = mix(ok);
  return { items: all.slice((page - 1) * PAGE, page * PAGE), total: all.length };
}
export const search = (q: string, page: number) => list(q, PAGE, page);
export const isWholesaleId = (id: string) => /^d\d{3,12}$/.test(id);
export const detail = (id: string) => isWholesaleId(id) ? view(id.slice(1)) : Promise.resolve(null);
/** 연결 점검용. 실제 상품 하나의 설명이 글자와 사진으로 얼마나 오는지 개수만 센다. */
export async function checkInfo() {
  if (!wholesaleReady()) return "no-key";
  try { const first = (await list("천연수세미", 40, 1)).items.slice(0, 3); // 임시: 실제 글 모양 확인
    for (const kw of ["천연수세미", "에코백", "고체샴푸"]) for (const x of (await list(kw, 40, 1)).items.slice(0, 3)) { const raw = await call({ ver: "4.5", mode: "getItemView", no: x.id.slice(1) }), i = readInfo(raw), h = String(raw?.desc?.contents?.item ?? ""); console.info("견본", JSON.stringify({ n: x.name.slice(0, 30), f: i.facts, t: i.text.slice(0, 400), m: i.memo, l: i.license, img: [...h.matchAll(/src=["']?https?:\/\/([^/"']+)/gi)].map((m) => m[1]).slice(0, 4), h: h.slice(0, 250) })); } return (await Promise.all(first.map((x) => detail(x.id)))).map((d) => d ? `정보${d.info.facts.length} 글자${d.info.text.length} 사진${d.info.photos.length}/${d.info.shots} ${d.photoOk ? "허용" : "불가"}` : "없음"); }
  catch (e) { console.error("checkInfo", e instanceof Error ? e.message : e); return "error"; }
}
