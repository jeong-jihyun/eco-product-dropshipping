import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import ItemCard from "@/components/ItemCard";
import { currentUser } from "@/lib/session";
import { listProducts, MAX_PRODUCTS } from "@/lib/store";
import { Busy, CATS, PAGE, search, shelf } from "@/lib/wholesale";
export const metadata: Metadata = { title: "찾기" };
const one = (v: unknown) => typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, 40) : "";
const MSG: Record<string, string> = { gone: "그 상품은 지금 도매매에서 팔지 않아 담지 못했습니다. 다른 상품을 골라 주십시오.", full: `상품은 ${MAX_PRODUCTS}개까지 담을 수 있습니다. 안 쓰는 상품을 빼고 다시 담아 주십시오.`, busy: "도매매에서 상품 정보를 받지 못해 담지 못했습니다. 잠시 뒤에 다시 눌러 주십시오." };
export default async function Find({ searchParams }: { searchParams: Promise<Record<string, unknown>> }) {
  const sp = await searchParams, q = one(sp.q), cat = !q && CATS.some((c) => c.name === sp.cat) ? one(sp.cat) : "", page = Math.min(200, Math.max(1, Number.parseInt(one(sp.page)) || 1)), u = await currentUser();
  const have = new Set(u ? (await listProducts(u.id)).map((p) => p.id) : []);
  let why = "";
  const got = await (q ? search(q, page) : shelf(cat, page)).catch((e) => { console.error("find", e instanceof Error ? e.message : e); why = e instanceof Busy ? "지금 찾는 사람이 많습니다. 1분 뒤에 다시 눌러 주십시오." : "도매매에서 상품을 불러오지 못했습니다. 잠시 뒤에 다시 눌러 주십시오."; return null; });
  const url = (o: { cat?: string; page?: number }) => { const c = o.cat ?? cat, s = new URLSearchParams({ ...(q && o.cat === undefined && { q }), ...(c && { cat: c }), ...((o.page ?? 1) > 1 && { page: String(o.page) }) }).toString(); return s ? `/find?${s}` : "/find"; };
  const last = got ? Math.max(1, Math.ceil(got.total / PAGE)) : 1, e = MSG[one(sp.e)];
  if (got && got.total && page > last) redirect(url({ page: last }));
  return (
    <div className="stack"><h1>도매 상품 찾기</h1>
      {e && <p className="note bad" role="alert">{e}</p>}
      <form className="find" action="/find"><label>상품 이름<input key={q} name="q" type="search" defaultValue={q} maxLength={40} placeholder="예: 대나무 칫솔" /></label><button className="btn main">찾기</button></form>
      <div className="cats">{CATS.map((c) => <Link key={c.name} href={url({ cat: cat === c.name ? "" : c.name })} scroll={false} className={`cat ${c.tone}`} aria-current={cat === c.name ? "true" : undefined}><img src={`/img/${c.img}.webp`} alt="" />{c.name}</Link>)}</div>
      <div className="row between" id="list"><h2>{q ? `"${q}" 찾은 상품` : `${cat || "모든"} 상품`}{got ? ` ${got.total.toLocaleString("ko-KR")}개` : ""}</h2>{(cat || q) && <Link href="/find" className="link">전체 보기</Link>}</div>
      <p className="mute">도매매에서 검색어로 모은 실제 상품입니다. 친환경인지 확인한 것은 아니니 담은 뒤 근거를 확인해 주십시오.</p>
      {!got ? <div className="card stack"><p>{why}</p><Link href={url({ page })} className="btn main" style={{ justifySelf: "start" }}>다시 불러오기</Link></div>
        : got.items.length ? <div className="pcs">{got.items.map((m) => <ItemCard key={m.id} m={m} have={have.has(m.id)} />)}</div>
        : <div className="card"><p>{"찾는 상품이 없습니다. 낱말을 줄이거나 다른 이름으로 찾아보십시오."}</p></div>}
      {got && last > 1 && <nav className="pages" aria-label="쪽">{page > 1 && <Link className="btn sm" href={`${url({ page: page - 1 })}#list`}>이전</Link>}<span className="num">{page} / {last.toLocaleString("ko-KR")}</span>{page < last && <Link className="btn sm" href={`${url({ page: page + 1 })}#list`}>다음</Link>}</nav>}
    </div>);
}
