import type { Metadata } from "next";
import Link from "next/link";
import { dropOrder, unlinkOrder } from "../actions";
import Ask from "@/components/Ask";
import LinkOrder from "@/components/LinkOrder";
import NotYet from "@/components/NotYet";
import OrderCoach, { QuitPractice } from "@/components/OrderCoach";
import OrderLine from "@/components/OrderLine";
import OrderSteps from "@/components/OrderSteps";
import Submit from "@/components/Submit";
import { MARKETS } from "@/lib/order";
import { isDemo, waiting, type Full } from "@/lib/orders";
import { saleState } from "@/lib/sale";
import { requireUser } from "@/lib/session";
import { listProducts } from "@/lib/store";
export const metadata: Metadata = { title: "주문 확인" };
const n = (v?: string) => /^\d{1,4}$/.test(v ?? "") ? Number(v) : 0;
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser("/orders/check"), [all, goods, sp] = await Promise.all([waiting(u.id), listProducts(u.id), searchParams]);
  if (!all.length) return <NotYet title="주문 확인" now="check" link={false} />;
  const demo = all.some(isDemo);
  const by = new Map(goods.map((g) => [g.id, g])), ok = (o: Full) => !!o.pid && by.has(o.pid), need = new Map<string, Full[]>(), groups = new Map<string, Full[]>();
  for (const o of all) { const m = ok(o) ? groups : need, k = ok(o) ? `${o.market}|${o.no}` : `${o.market}|${o.title}|${o.option}`; m.set(k, [...(m.get(k) ?? []), o]); }
  const pics = goods.map((g) => ({ id: g.id, name: g.name, img: g.img, supplier: g.supplier })), notes = [n(sp.added) && `새 주문 ${n(sp.added)}줄을 저장했습니다.`, n(sp.old) && `이미 올린 ${n(sp.old)}줄은 건너뛰었습니다.`, n(sp.off) && `취소된 ${n(sp.off)}줄은 뺐습니다.`].filter(Boolean).join(" ");
  return <div className="stack flow"><h1>주문 확인</h1><OrderSteps now="check" open />{demo && <OrderCoach step={need.size ? "check" : "ready"} />}{notes && <p className="note" role="status">{notes}</p>}{sp.e && <p className="note bad" role="alert">처리하지 못했습니다. 다시 눌러 주십시오.</p>}
    {!demo && <p className="tip">{need.size ? "판매처의 상품 이름이 내 상품과 달라, 무엇을 보낼지 앱이 모르는 주문입니다. 보낼 상품을 골라 주십시오." : "모든 주문을 내 상품과 연결했습니다. 수량과 옵션을 확인하십시오."}</p>}
    {need.size > 0 && (goods.length ? [...need.values()].map((l) => <LinkOrder key={l[0].id} id={l[0].id} title={l[0].title} option={l[0].option} market={MARKETS[l[0].market]} count={l.length} goods={pics} here={demo} />) : <p className="note warn">연결할 상품이 없습니다. <Link href="/find"><b>먼저 상품을 담아 주십시오.</b></Link></p>)}
    {need.size === 0 && <Link href="/orders/pack" className={`btn main wide ${demo ? "here" : ""}`}>다음: 묶기</Link>}
    <div className="stack boxes">{[...groups.values()].map((l) => <section className="ord" key={l[0].id}><div><b>{l[0].who?.name ?? "고객 정보를 열지 못했습니다"}</b><p className="mute">{MARKETS[l[0].market]} {l[0].no}</p></div>
      {l.map((o) => { const g = by.get(o.pid!)!, count = o.qty * o.per, unit = g.unit ?? 1, warn = [!demo && saleState(g, u.minMargin).step !== "on" && "판매 승인 전이거나 다시 확인해야 하는 상품입니다.", unit > 1 && count % unit !== 0 && `이 상품은 ${unit}개 단위로 주문합니다. 지금은 ${count}개입니다.`].filter(Boolean).join(" ");
        return <div key={o.id} className="tight"><OrderLine img={g.img} name={g.name} sub={[o.option, o.per > 1 && `주문 ${o.qty}개, 개당 ${o.per}개 발송`].filter(Boolean).join(", ")} qty={count} />{warn && <p className="note warn">{warn}</p>}
          <details className="more"><summary>바꾸기</summary><p className="mute">판매처 상품: {o.title}</p><div className="row"><form action={unlinkOrder}><input type="hidden" name="id" value={o.id} /><Submit className="btn sm" busy="푸는 중">다른 상품으로 연결</Submit></form><Ask action={dropOrder} label="이 줄 빼기" ask="이 줄을 지웁니다. 주문 파일을 다시 올리면 다시 들어옵니다." yes="지우기"><input type="hidden" name="ids" value={o.id} /><input type="hidden" name="to" value="check" /></Ask></div></details></div>; })}
      {l[0].who && !l[0].who.zip && <p className="note warn">우편번호가 없습니다. 발주할 때 확인해 주십시오.</p>}</section>)}</div>
    {need.size === 0 && groups.size > 4 && <Link href="/orders/pack" className="btn main wide">다음: 묶기</Link>}{demo && <QuitPractice />}</div>;
}
