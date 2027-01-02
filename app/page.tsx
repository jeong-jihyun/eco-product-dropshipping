import Link from "next/link";
import Icon from "@/components/Icon";
import ItemCard from "@/components/ItemCard";
import { calc, won } from "@/lib/calc";
import { certState } from "@/lib/cert";
import { look, STEPS } from "@/lib/guide";
import { src } from "@/lib/img";
import { saleState } from "@/lib/sale";
import { currentUser } from "@/lib/session";
import { waitingCount } from "@/lib/orders";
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
  const [list, orders] = await Promise.all([listProducts(u.id), waitingCount(u.id).catch((e) => { console.error("waitingCount", e instanceof Error ? e.message : e); return 0; })]);
  /** 다시 확인할 상품을 먼저, 그다음 아직 끝나지 않은 가장 최근 상품을 보여 준다. */
  const jobs = list.map((p) => { const l = look(u, p); return { p, a: saleState(p, u.minMargin), now: l.now, n: ["price", "cert", "text", "approve"].filter((k) => l.done[k]).length }; }).filter((x) => x.now !== "order"), job = jobs.find((x) => x.a.step === "again") ?? jobs[0];
  const todo = list.flatMap((p) => { const s = certState(p.cert, u.alertDays); return s.todo ? [{ p, s }] : []; }).sort((a, b) => (a.s.tone === "bad" ? 0 : 1) - (b.s.tone === "bad" ? 0 : 1) || (a.p.cert?.end ?? "").localeCompare(b.p.cert?.end ?? ""));
  const sale = list.map((p) => ({ p, a: saleState(p, u.minMargin) })).filter((x) => x.a.step === "again" || x.a.step === "ready").sort((a, b) => (a.a.step === "again" ? 0 : 1) - (b.a.step === "again" ? 0 : 1));
  return (
    <div className="home">
      <Link href="/find" className="srch"><Icon name="find" />도매 상품 찾기</Link>
      <h1>오늘 할 일</h1>
      {orders > 0 && <section className="ord need"><div className="row between"><h2>발주할 주문</h2><span className="st warn">상품 {orders}줄</span></div><p>올린 주문을 확인하고 발주서를 만들 차례입니다.</p><Link href="/orders" className="btn main wide">주문 처리하기</Link></section>}
      {!job ? <section className="ban"><div><h2>{list.length ? "새로 할 일이 없습니다" : `${u.shop}의 첫 상품 담기`}</h2><p>{list.length ? "주문이 들어오면 '주문' 화면에 판매처의 주문 파일을 올리십시오." : "하나만 담아도 나머지 순서를 차례로 안내합니다."}</p><Link href="/find" className="btn main sm">상품 찾기</Link></div><img src="/img/banner.webp" alt="" /></section>
        : <section className="job"><img src={src(job.p.img)} alt="" referrerPolicy="no-referrer" /><div><h2>{STEPS.find((s) => s.id === job.now)!.name}</h2><p className="name">{job.p.name}</p><p className="mute">{job.a.step === "again" ? "승인한 뒤에 내용이 바뀌어 다시 확인해야 합니다." : job.now === "upload" ? "승인을 마쳤습니다. 판매처에 등록할 차례입니다." : `네 가지 중 ${job.n}가지 완료`}</p></div><Link href={`/goods/${job.p.id}`} className="btn main wide">이어서 진행</Link></section>}
      <Link href="/guide" className="link">전체 순서와 사용법 보기<Icon name="go" /></Link>
      {todo.length > 0 && <section><h2>확인할 인증 {todo.length}개</h2>{todo.slice(0, 5).map(({ p, s }) => <Link key={p.id} href={`/goods/${p.id}?s=cert`} className="item"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><span className="tight" style={{ gap: 4 }}><b>{p.name}</b><span><span className={`st ${s.tone}`}>{s.label}</span></span><span className="mute">{s.todo}</span></span><Icon name="go" /></Link>)}{todo.length > 5 && <Link href="/goods" className="link">모두 보기</Link>}</section>}
      {sale.length > 0 && <section><h2>판매 승인할 상품 {sale.length}개</h2>{sale.slice(0, 5).map(({ p, a }) => <Link key={p.id} href={`/goods/${p.id}?s=done`} className="item"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><span className="tight" style={{ gap: 4 }}><b>{p.name}</b><span><span className={`st ${a.tone}`}>{a.label}</span></span><span className="mute">{a.lacks.length ? `${a.lacks.map((x) => x.name).join(", ")} 확인이 남았습니다.` : a.step === "again" ? "내용이 바뀌었습니다. 다시 승인해 주십시오." : "확인이 모두 끝났습니다."}</span></span><Icon name="go" /></Link>)}{sale.length > 5 && <Link href="/goods" className="link">모두 보기</Link>}</section>}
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
