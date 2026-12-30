import Link from "next/link";
import Icon from "@/components/Icon";
import ItemCard from "@/components/ItemCard";
import { calc, won } from "@/lib/calc";
import { CATALOG, CATS } from "@/lib/catalog";
import { currentUser } from "@/lib/session";
import { listProducts } from "@/lib/store";
export default async function Home({ searchParams }: { searchParams: Promise<{ bye?: string }> }) {
  const u = await currentUser();
  if (!u) return (
    <div className="home">
      {(await searchParams).bye && <p className="note" role="status">탈퇴했어요. 저장한 상품과 가게 정보를 모두 지웠습니다.</p>}
      <section className="ban hero"><div><h1>친환경 상품,<br />담고 계산하고 파세요</h1><p>도매 상품을 담으면 한 개 팔 때 얼마가 남는지 바로 보여 드려요.</p><div className="row"><Link href="/find" className="btn main">상품 둘러보기</Link><Link href="/login" className="btn">로그인</Link></div></div><img src="/img/banner.webp" alt="" /></section>
      <Shelf />
      <Link href="/privacy" className="link">개인정보를 어떻게 다루나요?</Link>
    </div>);
  const list = await listProducts(u.id), low = list.filter((p) => !calc(p, u.minMargin).ok);
  return (
    <div className="home">
      <Link href="/find" className="srch"><Icon name="find" />도매 상품 찾기</Link>
      <section className="ban"><div>{!list.length ? <><h1>{u.shop}의<br />첫 상품을 담아요</h1><Link href="/find" className="btn main sm">상품 찾기</Link></>
        : low.length ? <><h1>이익이 낮은 상품<br />{low.length}개가 있어요</h1><Link href={`/goods/${low[0].id}`} className="btn main sm">가격 고치기</Link></>
        : <><h1>상품 {list.length}개 모두<br />이익 기준을 넘어요</h1><Link href="/find" className="btn main sm">상품 더 찾기</Link></>}</div><img src="/img/banner.webp" alt="" /></section>
      {list.length > 0 && <section className="stack"><div className="row between"><h2>내 상품</h2><Link href="/goods" className="link">모두 보기</Link></div>
        <div className="pcs">{list.slice(0, 8).map((p) => { const c = calc(p, u.minMargin); return <Link key={p.id} href={`/goods/${p.id}`} className="pc"><img src={`/img/${p.img}.webp`} alt="" /><h3>{p.name}</h3><div><span className={`st ${c.ok ? "" : "bad"}`}>이익률 {c.rate.toFixed(0)}%</span></div><div className="end num"><b>{won(p.price)}</b></div></Link>; })}</div></section>}
      <Shelf have={list.map((p) => p.id)} />
    </div>);
}
/** 도매 상품 진열. 담지 않은 상품을 앞에 놓는다. */
function Shelf({ have = [] }: { have?: string[] }) {
  const items = [...CATALOG].sort((a, b) => Number(have.includes(a.id)) - Number(have.includes(b.id))).slice(0, 8);
  return <section className="stack"><div className="row between"><h2>둘러볼 도매 상품</h2><Link href="/find" className="link">모두 보기</Link></div>
    <div className="cats">{CATS.map((c) => <Link key={c.name} href={`/find?cat=${encodeURIComponent(c.name)}`} className={`cat ${c.tone}`}><img src={`/img/${c.img}.webp`} alt="" />{c.name}</Link>)}</div>
    <div className="pcs">{items.map((m) => <ItemCard key={m.id} m={m} have={have.includes(m.id)} />)}</div>
    <p className="mute">지금은 연습용 상품 {CATALOG.length}개예요.</p></section>;
}
