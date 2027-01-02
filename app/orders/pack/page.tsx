import type { Metadata } from "next";
import Link from "next/link";
import { splitOrder } from "../actions";
import NotYet from "@/components/NotYet";
import OrderCoach, { QuitPractice } from "@/components/OrderCoach";
import OrderLine from "@/components/OrderLine";
import OrderSteps from "@/components/OrderSteps";
import Submit from "@/components/Submit";
import { won } from "@/lib/calc";
import { canMerge } from "@/lib/order";
import { packed } from "@/lib/order-page";
export const metadata: Metadata = { title: "공급사별로 묶기" };
export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { boxes, img, need, demo } = await packed("/orders/pack");
  if (need) return <NotYet title="공급사별로 묶기" now="pack" link={need === "link"} />;
  const sum = (k: "goods" | "ship" | "saved") => boxes.reduce((a, b) => a + b[k], 0), saved = sum("saved");
  /** 따로 보내기로 한 줄 가운데 함께 묶을 짝이 있는 것만 다시 묶기를 보여 준다. */
  const pair = (o: { id: string; gid: string | null }, s: string) => boxes.some((b) => b.supplier === s && b.lines.some((x) => x.o.id !== o.id && x.o.gid === o.gid && canMerge(x.g)));
  return <div className="stack flow"><h1>공급사별로 묶기</h1><OrderSteps now="pack" open />{demo && <OrderCoach step="pack" />}{(await searchParams).e && <p className="note bad" role="alert">처리하지 못했습니다. 다시 눌러 주십시오.</p>}{!demo && <p className="tip">공급사와 받는 사람이 같고 묶음배송이 되는 상품만 한 상자로 묶습니다.</p>}
    <div className="sum"><div><span className="mute">상자</span><b>{boxes.length}개</b></div><div><span className="mute">상품값</span><b>{won(sum("goods"))}</b></div><div><span className="mute">배송비</span><b>{won(sum("ship"))}</b></div></div>
    <p className="note">{saved > 0 && `함께 묶어 배송비 ${won(saved)}을 줄였습니다. `}상품 화면에 저장한 공급가와 배송비로 계산한 예상 금액입니다. 실제 금액은 도매꾹 주문 화면에서 확인하십시오.</p>
    <Link href="/orders/sheet" className={`btn main wide ${demo ? "here" : ""}`}>다음: 발주서</Link>
    <div className="stack boxes">{boxes.map((b) => { const ids = b.lines.map((x) => x.o.id).join(","), one = b.lines[0], alone = b.lines.length === 1 && !!one.o.split && canMerge(one.g) && pair(one.o, b.supplier);
      return <section className="ord" key={b.key}><div className="row between"><div><b>{one.o.who?.name ?? "고객 정보를 열지 못했습니다"}</b><p className="mute">{b.supplier}</p></div>{b.lines.length > 1 && <span className="st">묶음</span>}</div>{b.lines.map(({ o, g }) => <OrderLine key={o.id} img={img.get(g.id)} name={g.name} sub={o.option} qty={o.qty * o.per} />)}
        <div className="row between"><span className="mute">상품값과 배송비</span><b className="num">{won(b.goods + b.ship)}</b></div>
        {(b.lines.length > 1 || alone) && <form action={splitOrder}><input type="hidden" name="ids" value={ids} /><input type="hidden" name="on" value={alone ? "0" : "1"} /><Submit className="btn sm wide" busy="바꾸는 중">{alone ? "다시 묶기" : "따로 보내기"}</Submit></form>}</section>; })}</div>{demo && <QuitPractice />}</div>;
}
