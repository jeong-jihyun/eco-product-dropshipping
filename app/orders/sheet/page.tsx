import type { Metadata } from "next";
import NotYet from "@/components/NotYet";
import OrderCoach, { QuitPractice } from "@/components/OrderCoach";
import OrderSteps from "@/components/OrderSteps";
import SheetCard from "@/components/SheetCard";
import { MARKETS, type Out } from "@/lib/order";
import { packed } from "@/lib/order-page";
export const metadata: Metadata = { title: "발주서 받기" };
export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { u, boxes, need, demo } = await packed("/orders/sheet");
  if (need) return <NotYet title="발주서 받기" now="sheet" link={need === "link"} />;
  const lost = boxes.some((b) => b.lines.some((x) => !x.o.who));
  const list = boxes.map((b, i) => ({ supplier: b.supplier, ids: b.lines.map((x) => x.o.id), rows: b.lines.flatMap(({ o, g }): Out[] => o.who ? [{ no: o.no, item: /^d\d+$/.test(g.id) ? g.id.slice(1) : "", name: g.name, option: o.option, qty: o.qty * o.per, who: o.who, market: MARKETS[o.market], box: i + 1, sender: u.shop }] : []) }));
  return <div className="stack flow"><h1>발주서 받기</h1><OrderSteps now="sheet" open />{demo ? <OrderCoach step="sheet" /> : <p className="tip">공급사에 보낼 표를 엑셀로 받습니다. 도매꾹에 한꺼번에 올리거나, 공급사마다 따로 보낼 수 있습니다.</p>}{(await searchParams).e && <p className="note bad" role="alert">표시하지 못했습니다. 주문을 확인하고 다시 눌러 주십시오.</p>}
    {lost ? <p className="note bad" role="alert">고객 정보를 열지 못한 주문이 있어 발주서를 만들지 않았습니다. 잠시 뒤에 새로고침해 주십시오.</p> : <SheetCard demo={demo} boxes={list} form={u.form ? { sheet: u.form.sheet, head: u.form.head, start: u.form.start, names: u.form.names, cols: u.form.cols, name: u.form.name, ext: u.form.ext } : null} />}{demo && <QuitPractice />}</div>;
}
