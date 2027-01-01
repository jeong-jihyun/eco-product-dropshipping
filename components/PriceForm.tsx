"use client";
import { useActionState, useState } from "react";
import { savePrice, type Result } from "@/app/actions";
import { calc, FIELDS, readPrice, won, type Key, type Price } from "@/lib/calc";
import { safe } from "@/lib/safe";
import Submit from "./Submit";
const COLOR = ["#F2994A", "#F7C48E", "#F3B9B0", "#B9A5E0", "#D9CDF1", "#F0D36A"];
export default function PriceForm({ id, price, min, floor = 0 }: { id: string; price: Price; min: number; floor?: number }) {
  const saved = Object.fromEntries(FIELDS.map((f) => [f.key, String(price[f.key])])) as Record<Key, string>, mark = Object.values(saved).join();
  const [v, setV] = useState(saved), [touched, setTouched] = useState(false), [seen, setSeen] = useState(mark), [more, setMore] = useState(false);
  /** 다른 창에서 저장한 가격이 오면 칸도 맞춘다. 예전 값을 보고 승인하지 않게 한다. */
  if (seen !== mark) { setSeen(mark); setV(saved); }
  const [state, run] = useActionState<Result, FormData>(async (s, f) => { const r = await safe(savePrice)(s, f); setTouched(false); return r; }, {});
  const r = readPrice((k) => v[k as Key]), c = r.price && calc(r.price, min), total = c ? Math.max(r.price!.price, c.parts.reduce((a, b) => a + b.value, 0), 1) : 1;
  const box = (list: readonly (typeof FIELDS)[number][]) => <div className={list.length > 1 ? "two three" : ""}>{list.map((f) => <label key={f.key}>{f.label}({f.unit})
        <input className="num" name={f.key} inputMode="decimal" autoComplete="off" value={v[f.key]} aria-invalid={!!r.errors[f.key]} onChange={(e) => { setV({ ...v, [f.key]: e.target.value }); setTouched(true); }} />
        {r.errors[f.key] && <span className="err">{r.errors[f.key]}</span>}</label>)}</div>;
  return (
    <form action={run} className="card stack" id="price">
      <input type="hidden" name="id" value={id} />
      <div className="row between"><h2>가격과 예상 이익</h2>{c && <span className={`st ${c.ok ? "" : "bad"}`}>이익률 {c.rate.toFixed(1)}%</span>}</div>
      {box(FIELDS.slice(0, 1))}
      <details open={more || FIELDS.slice(1).some((f) => r.errors[f.key])} onToggle={(e) => setMore(e.currentTarget.open)}><summary>비용 자세히 고치기</summary>{box(FIELDS.slice(1))}</details>
      {c ? <>
        <p>한 개 팔면 <b className="big num">{won(Math.abs(c.gain))}</b> {c.gain < 0 ? "손해입니다" : "남습니다"}</p>
        <div className="bar" aria-hidden="true">{c.parts.map((p, i) => <i key={p.name} style={{ width: `${p.value / total * 100}%`, background: COLOR[i] }} />)}{c.gain > 0 && <i style={{ width: `${c.gain / total * 100}%`, background: "var(--leaf)" }} />}</div>
        <div className="key num">{c.parts.map((p, i) => p.value > 0 && <Line key={p.name} color={COLOR[i]} name={p.name} value={won(p.value)} />)}<Line color="var(--leaf)" name="예상 이익" value={won(c.gain)} /></div>
        {!c.ok && <p className="note warn">{c.need ? `기준 ${min}%보다 낮습니다. 판매가가 ${won(c.need)} 이상이면 맞습니다.` : "수수료와 반품 비율이 커서 판매가만 올려서는 기준을 맞출 수 없습니다."}</p>}
      </> : <p className="mute">표시된 칸을 고치면 이익을 다시 계산합니다.</p>}
      {r.price && r.price.price < floor && <p className="note bad">공급사가 정한 최저 판매가 {won(floor)}보다 낮습니다. 이보다 싸게 팔면 공급이 막힐 수 있습니다.</p>}
      <p className="mute">세금은 뺀 예상값입니다. 실제 정산액과 다를 수 있습니다.</p>
      {state.error && <p className="note bad" role="alert">{state.error}</p>}
      {state.ok && !touched && <p className="note" role="status">{state.ok}</p>}
      <Submit className="btn main wide" busy="저장하는 중">가격 저장</Submit>
    </form>
  );
}
function Line({ color, name, value }: { color: string; name: string; value: string }) { return <><i style={{ background: color }} /><span>{name}</span><b>{value}</b></>; }
