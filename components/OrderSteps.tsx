import Link from "next/link";
const S = [["upload", "올리기"], ["check", "확인"], ["pack", "묶기"], ["sheet", "발주서"]] as const;
/** 발주 순서. 저장한 주문이 있어야 뒤의 순서로 갈 수 있다. */
export default function OrderSteps({ now, open }: { now: string; open: boolean }) {
  const at = S.findIndex(([k]) => k === now);
  return <nav className="steps" aria-label="발주 순서">{S.map(([k, n], i) => { const c = <><i>{i < at ? <svg viewBox="0 0 24 24" aria-label="완료"><path d="m5 13 5 5 9-11" /></svg> : i + 1}</i>{n}</>; return open || i <= at ? <Link key={k} href={`/orders/${k}`} className={i < at ? "ok" : ""} aria-current={i === at ? "step" : undefined}>{c}</Link> : <span key={k}>{c}</span>; })}</nav>;
}
