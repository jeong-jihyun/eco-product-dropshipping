import type { Metadata } from "next";
import Link from "next/link";
import { dropOrder, stopPractice, unsendOrders, wipeOrders } from "./actions";
import Ask from "@/components/Ask";
import OrderLine from "@/components/OrderLine";
import Submit from "@/components/Submit";
import { won } from "@/lib/calc";
import { MARKETS } from "@/lib/order";
import { isDemo, sent, waiting, type Full } from "@/lib/orders";
import { currentUser } from "@/lib/session";
export const metadata: Metadata = { title: "주문" };
const day = (s: string) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(s)), SHOW = 50;
const Hero = ({ to }: { to: string }) => <section className="ban hero"><div><h2>주문 파일을 올리면 발주서가 됩니다</h2><p>판매처에서 받은 엑셀을 공급사별로 나누고, 함께 보낼 주문을 묶습니다.</p><div className="row"><Link href={to} className="btn main">주문 파일 올리기</Link><Link href="/orders/practice" className="btn">연습하기</Link></div></div><img src="/img/t-bag.webp" alt="" /></section>;
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await currentUser(), sp = await searchParams;
  if (!u) return <div className="stack flow"><h1>주문</h1><Hero to="/login?next=/orders/upload" /></div>;
  const [wait, done] = await Promise.all([waiting(u.id), sent(u.id)]), q = (sp.q ?? "").trim().slice(0, 40), boxes = new Map<string, Full[]>();
  for (const o of done) boxes.set(o.box ?? o.id, [...(boxes.get(o.box ?? o.id) ?? []), o]);
  const hit = (l: Full[]) => !q || l.some((o) => [o.no, o.title, o.snap?.name, o.snap?.supplier, o.who?.name].some((x) => x?.toLowerCase().includes(q.toLowerCase()))), list = [...boxes.values()].filter(hit), people = new Set(wait.map((o) => `${o.market}|${o.no}`)).size, kept = done.filter((o) => o.enc).length;
  const demoDone = !wait.some(isDemo) && done.some(isDemo), msg = sp.clean ? "예시 주문을 모두 지웠습니다." : demoDone ? "" : sp.sent ? "발주한 것으로 표시했습니다. 송장번호를 넣는 기능은 다음 단계에서 추가합니다." : sp.back ? "발주 전으로 되돌렸습니다." : sp.wiped ? "고객 정보를 지웠습니다." : "";
  return <div className="stack flow"><div className="row between"><h1>주문</h1>{(wait.length > 0 || done.length > 0) && <Link href="/orders/upload" className="btn sm main">주문 파일 올리기</Link>}</div>
    {msg && <p className="note" role="status">{msg}</p>}{sp.e && <p className="note bad" role="alert">처리하지 못했습니다. 다시 눌러 주십시오.</p>}
    {demoDone && <section className="ord need"><h2>연습을 마쳤습니다</h2><p>방금 한 일이 주문 처리의 전부입니다. 실제로는 받은 엑셀을 공급사에 보내거나 도매꾹에 올려 결제하고, 그 뒤에 &apos;발주했습니다&apos;를 누릅니다.</p><p>아래에 &apos;발주함&apos;으로 보이는 것은 예시 주문입니다.</p><form action={stopPractice}><Submit className="btn main wide" busy="지우는 중">예시 주문 지우고 끝내기</Submit></form></section>}
    {!wait.length && !done.length && <Hero to="/orders/upload" />}
    {wait.length > 0 && <section className="ord need"><div className="row between"><h2>{wait.some(isDemo) ? "연습 중인 예시 주문" : "발주할 주문"} {people}건</h2><span className="st warn">상품 {wait.length}줄</span></div><p>{wait.some((o) => !o.pid) ? "내 상품과 연결할 주문이 있습니다." : "연결을 마쳤습니다. 묶어서 발주서를 만드십시오."}</p><Link href={wait.some((o) => !o.pid) ? "/orders/check" : "/orders/pack"} className="btn main wide">이어서 진행</Link></section>}
    {!wait.length && done.length > 0 && !demoDone && <Link href="/orders/practice" className="btn wide">예시 주문으로 연습하기</Link>}
    {done.length > 0 && <><div className="row between"><h2>발주한 주문 {boxes.size}상자</h2></div>{(boxes.size > 5 || q) && <form className="find" action="/orders"><label>주문 찾기<input name="q" defaultValue={q} placeholder="주문번호, 이름, 상품" /></label><button className="btn">찾기</button></form>}
      {!list.length && <p className="mute">찾는 주문이 없습니다.</p>}
      <div className="stack boxes">{list.slice(0, SHOW).map((l) => { const a = l[0], ids = l.map((o) => o.id).join(","), w = a.who, pay = l.every((o) => o.pay !== null) ? l.reduce((s, o) => s + o.pay!, 0) : null;
        return <section className="ord" key={ids}><div className="row between"><div><b>{w?.name ?? (a.enc ? "고객 정보를 열지 못했습니다" : "고객 정보 지움")}</b><p className="mute">{MARKETS[a.market]} {a.no}</p><p className="mute">{a.snap?.supplier}, {day(a.sentAt!)}</p></div><span className="st">발주함</span></div>
          {l.map((o) => <OrderLine key={o.id} img={o.snap?.img} name={o.snap?.name ?? o.title} sub={o.option} qty={o.qty * o.per} />)}{pay !== null && <div className="row between"><span className="mute">손님 결제 금액</span><b className="num">{won(pay)}</b></div>}
          <details className="more"><summary>자세히</summary>{w && <dl className="facts">{[["전화번호", w.tel], ["다른 번호", w.tel2], ["주소", `${w.zip} ${w.addr}`], ["배송 메시지", w.msg]].filter(([, v]) => v.trim()).map(([k, v]) => <div key={k} className="pair"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            <div className="row">{a.enc && <><form action={unsendOrders}><input type="hidden" name="ids" value={ids} /><Submit className="btn sm" busy="되돌리는 중">발주 전으로 되돌리기</Submit></form><Ask action={wipeOrders} label="고객 정보 지우기" ask="이 주문의 이름, 전화번호, 주소를 지웁니다. 되돌릴 수 없습니다." yes="지우기"><input type="hidden" name="ids" value={ids} /></Ask></>}<Ask action={dropOrder} label="주문 기록 지우기" ask="이 상자의 주문 기록을 모두 지웁니다. 되돌릴 수 없습니다." yes="지우기"><input type="hidden" name="ids" value={ids} /></Ask></div></details></section>; })}</div>
      {list.length > SHOW && <p className="mute">최근 {SHOW}상자만 보입니다. 나머지는 주문 찾기로 찾으십시오.</p>}
      <section className="card stack" id="people"><h2>고객 정보</h2>{kept ? <><p>발주한 주문 {kept}줄의 이름, 전화번호, 주소를 암호로 잠가 보관하고 있습니다. 직접 지울 때까지 남아 있습니다.</p><p className="note warn">배송과 교환, 환불이 끝난 주문의 고객 정보는 지우는 것이 안전합니다.</p><Ask action={wipeOrders} label="발주한 주문의 고객 정보 모두 지우기" ask="발주한 주문 전체의 이름, 전화번호, 주소를 지웁니다. 주문번호와 상품, 금액은 남습니다. 되돌릴 수 없습니다." yes="모두 지우기"><input type="hidden" name="all" value="1" /></Ask></> : <p>발주한 주문의 이름, 전화번호, 주소는 남아 있지 않습니다. 주문번호와 상품, 금액만 보관합니다.</p>}</section></>}</div>;
}
