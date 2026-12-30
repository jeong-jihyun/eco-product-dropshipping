import type { Metadata } from "next";
import Link from "next/link";
import ItemCard from "@/components/ItemCard";
import { CATS, search } from "@/lib/catalog";
import { currentUser } from "@/lib/session";
import { listProducts } from "@/lib/store";
export const metadata: Metadata = { title: "찾기" };
const one = (v: unknown) => typeof v === "string" ? v.trim().slice(0, 40) : "";
export default async function Find({ searchParams }: { searchParams: Promise<Record<string, unknown>> }) {
  const sp = await searchParams, q = one(sp.q), cat = CATS.some((c) => c.name === sp.cat) ? one(sp.cat) : "", u = await currentUser();
  const have = new Set(u ? (await listProducts(u.id)).map((p) => p.id) : []), found = search(q, cat);
  const url = (c: string) => { const s = new URLSearchParams({ ...(q && { q }), ...(c && { cat: c }) }).toString(); return s ? `/find?${s}` : "/find"; };
  return (
    <div className="stack"><h1>도매 상품 찾기</h1>
      <p className="note warn">지금은 연습용 상품이에요. 2단계에서 도매꾹 상품 검색으로 바뀝니다.</p>
      <form className="find" action="/find"><label>상품 이름<input key={q} name="q" type="search" defaultValue={q} maxLength={40} placeholder="예: 칫솔, 비누" /></label>{cat && <input type="hidden" name="cat" value={cat} />}<button className="btn main">찾기</button></form>
      <div className="cats">{CATS.map((c) => <Link key={c.name} href={url(cat === c.name ? "" : c.name)} scroll={false} className={`cat ${c.tone}`} aria-current={cat === c.name ? "true" : undefined}><img src={`/img/${c.img}.webp`} alt="" />{c.name}</Link>)}</div>
      <div className="row between"><h2>{cat || "전체"} 상품 {found.length}개</h2>{(cat || q) && <Link href="/find" className="link">전체 보기</Link>}</div>
      {found.length ? <div className="pcs">{found.map((m) => <ItemCard key={m.id} m={m} have={have.has(m.id)} />)}</div>
        : <div className="card stack"><p>찾는 상품이 없어요. 다른 이름으로 찾아보세요.</p></div>}
    </div>);
}
