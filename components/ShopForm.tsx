"use client";
import { useActionState, useState } from "react";
import { saveShop, type Result } from "@/app/actions";
import { safe } from "@/lib/safe";
import Submit from "./Submit";
export default function ShopForm(p: { shop: string; alertDays: number; minMargin: number }) {
  const [v, setV] = useState({ shop: p.shop, alertDays: String(p.alertDays), minMargin: String(p.minMargin) });
  const [state, run] = useActionState<Result, FormData>(safe(saveShop), {});
  const field = (k: keyof typeof v, label: string, num = true) => <label>{label}<input name={k} value={v[k]} maxLength={num ? 4 : 20} inputMode={num ? "numeric" : undefined} autoComplete="off" aria-invalid={!!state.errors?.[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />{state.errors?.[k] && <span className="err">{state.errors[k]}</span>}</label>;
  return (
    <form action={run} className="card stack"><h2>가게와 기준</h2>
      {field("shop", "가게 이름", false)}
      <div className="two">{field("alertDays", "인증 만료 알림(일 전)")}{field("minMargin", "최소 이익률(%)")}</div>
      {state.error && <p className="note bad" role="alert">{state.error}</p>}{state.ok && <p className="note" role="status">{state.ok}</p>}
      <Submit busy="저장하는 중">저장</Submit>
    </form>
  );
}
