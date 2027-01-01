import Link from "next/link";
import Icon from "@/components/Icon";
import ItemCard from "@/components/ItemCard";
import { calc, won } from "@/lib/calc";
import { certState } from "@/lib/cert";
import { src } from "@/lib/img";
import { saleState } from "@/lib/sale";
import { currentUser } from "@/lib/session";
import { listProducts } from "@/lib/store";
import { CATS, shelf, wholesaleReady } from "@/lib/wholesale";
export default async function Home({ searchParams }: { searchParams: Promise<{ bye?: string }> }) {
  const u = await currentUser();
  if (!u) return (
    <div className="home">
      {(await searchParams).bye && <p className="note" role="status">탈퇴했습니다. 저장한 상품과 가게 정보를 모두 지웠습니다.</p>}
      <section className="ban hero"><div><h1>친환경 상품,<br />담고 계산하여 판매하기</h1><p>도매 상품을 담으면 한 개 팔 때 얼마가 남는지 바로 보여 드립니다.</p><div className="row"><Link href="/find" className="btn main">상품 둘러보기</Link><Link href="/login" className="btn">로그인</Link></div></div><img src="/img/banner.webp" alt="" /></section>
      <Start />
      <Shelf />
      <Link href="/privacy" className="link">개인정보 처리 안내</Link>
    </div>);
  const list = await listProducts(u.id), low = list.filter((p) => !calc(p, u.minMargin).ok);
  const todo = list.flatMap((p) => { const s = certState(p.cert, u.alertDays); return s.todo ? [{ p, s }] : []; }).sort((a, b) => (a.s.tone === "bad" ? 0 : 1) - (b.s.tone === "bad" ? 0 : 1) || (a.p.cert?.end ?? "").localeCompare(b.p.cert?.end ?? ""));
  const sale = list.map((p) => ({ p, a: saleState(p, u.minMargin) })).filter((x) => x.a.step === "again" || x.a.step === "ready").sort((a, b) => (a.a.step === "again" ? 0 : 1) - (b.a.step === "again" ? 0 : 1));
  return (
    <div className="home">
      <Link href="/find" className="srch"><Icon name="find" />도매 상품 찾기</Link>
      <section className="ban"><div>{!list.length ? <><h1>{u.shop}의<br />첫 상품 담기</h1><Link href="/find" className="btn main sm">상품 찾기</Link></>
        : low.length ? <><h1>이익이 낮은 상품<br />{low.length}개가 있습니다</h1><Link href={`/goods/${low[0].id}`} className="btn main sm">가격 고치기</Link></>
        : <><h1>상품 {list.length}개 모두<br />이익 기준 충족</h1><Link href="/find" className="btn main sm">상품 더 찾기</Link></>}</div><img src="/img/banner.webp" alt="" /></section>
      {!list.some((p) => p.approval) && <Start />}
      {todo.length > 0 && <section><h2>확인할 인증 {todo.length}개</h2>{todo.slice(0, 5).map(({ p, s }) => <Link key={p.id} href={`/goods/${p.id}#cert`} className="item"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><span className="tight" style={{ gap: 4 }}><b>{p.name}</b><span><span className={`st ${s.tone}`}>{s.label}</span></span><span className="mute">{s.todo}</span></span><Icon name="go" /></Link>)}{todo.length > 5 && <Link href="/goods" className="link">모두 보기</Link>}</section>}
      {sale.length > 0 && <section><h2>판매 승인할 상품 {sale.length}개</h2>{sale.slice(0, 5).map(({ p, a }) => <Link key={p.id} href={`/goods/${p.id}#sale`} className="item"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><span className="tight" style={{ gap: 4 }}><b>{p.name}</b><span><span className={`st ${a.tone}`}>{a.label}</span></span><span className="mute">{a.lacks.length ? `${a.lacks.map((x) => x.name).join(", ")} 확인이 남았습니다.` : a.step === "again" ? "내용이 바뀌었습니다. 다시 승인해 주십시오." : "확인이 모두 끝났습니다."}</span></span><Icon name="go" /></Link>)}{sale.length > 5 && <Link href="/goods" className="link">모두 보기</Link>}</section>}
      {list.length > 0 && <section className="stack"><div className="row between"><h2>내 상품</h2><Link href="/goods" className="link">모두 보기</Link></div>
        <div className="pcs">{list.slice(0, 8).map((p) => { const c = calc(p, u.minMargin); return <Link key={p.id} href={`/goods/${p.id}`} className="pc"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><h3>{p.name}</h3><div><span className={`st ${c.ok ? "" : "bad"}`}>이익률 {c.rate.toFixed(0)}%</span></div><div className="end num"><b>{won(p.price)}</b></div></Link>; })}</div></section>}
      <Shelf have={list.map((p) => p.id)} />
    </div>);
}
/** 아직 승인한 상품이 없는 사람에게 사용법을 먼저 알린다. */
function Start() { return <Link href="/guide" className="start"><span><b>처음 이용하는 경우</b><span className="mute">상품 담기부터 주문 처리까지의 순서를 안내합니다.</span></span><span className="link">사용법 보기<Icon name="go" /></span></Link>; }
/** 도매매 상품 진열. 불러오지 못해도 첫 화면은 열린다. */
async function Shelf({ have = [] }: { have?: string[] }) {
  const got = wholesaleReady() ? await shelf().catch((e) => { console.error("shelf", e instanceof Error ? e.message : e); return null; }) : null;
  return <section className="stack"><div className="row between"><h2>둘러볼 도매 상품{got ? ` ${got.total}개` : ""}</h2><Link href="/find" className="link">모두 보기</Link></div>
    <div className="cats">{CATS.map((c) => <Link key={c.name} href={`/find?cat=${encodeURIComponent(c.name)}`} className={`cat ${c.tone}`}><img src={`/img/${c.img}.webp`} alt="" />{c.name}</Link>)}</div>
    {got ? <><div className="pcs">{got.items.slice(0, 12).map((m) => <ItemCard key={m.id} m={m} have={have.includes(m.id)} />)}</div><Link href="/find" className="btn wide">상품 {got.total}개 모두 보기</Link></>
      : <p className="note warn">도매 상품을 불러오지 못했습니다. 잠시 뒤에 새로고침해 주십시오.</p>}</section>;
}
