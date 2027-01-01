"use client";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
export type Step = { id: string; name: string; ok: boolean; why: string; panel: ReactNode };
const AT: Record<string, string> = { price: "price", cert: "cert", claim: "text", sale: "done", list: "done" };
/** 할 일을 한 번에 하나씩 보여 준다. 숨긴 칸도 그대로 두어 적던 내용이 사라지지 않게 한다. */
export default function Steps({ steps, first, next }: { steps: Step[]; first: string; next: boolean }) {
  const [cur, setCur] = useState(first), top = useRef<HTMLDivElement>(null), aim = useRef(""), i = Math.max(0, steps.findIndex((s) => s.id === cur)), after = steps[i + 1];
  const open = (hash: string) => { const s = AT[hash]; if (s) { aim.current = hash; setCur(s); requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView()); } return !!s; };
  useEffect(() => { const f = () => void open(location.hash.slice(1)); f(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  const click = (e: MouseEvent) => { const a = (e.target as Element).closest("a")?.getAttribute("href"); if (a?.startsWith("#")) open(a.slice(1)); };
  return <div className="stack" onClick={click} ref={top}>
    <div className="steps" role="tablist" aria-label="판매 준비 순서">{steps.map((s, n) => <button key={s.id} type="button" role="tab" id={`tab-${s.id}`} aria-selected={n === i} aria-controls={`step-${s.id}`} className={s.ok ? "ok" : ""} onClick={() => setCur(s.id)}><i>{s.ok ? <svg viewBox="0 0 24 24" aria-label="완료"><path d="m5 13 5 5 9-11" /></svg> : n + 1}</i>{s.name}</button>)}</div>
    {steps.map((s, n) => <div key={s.id} id={`step-${s.id}`} role="tabpanel" aria-labelledby={`tab-${s.id}`} className="panel stack" hidden={n !== i}><p className="tip">{s.why}</p>{s.panel}</div>)}
    {next && steps[i].ok && after && <button type="button" className="btn main wide" onClick={() => { setCur(after.id); top.current?.scrollIntoView(); }}>다음: {after.name}</button>}
  </div>;
}
