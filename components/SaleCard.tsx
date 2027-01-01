"use client";
import { useActionState } from "react";
import { approveSale, stopSale, type Result } from "@/app/actions";
import type { Approval, Log, Point, saleState } from "@/lib/sale";
import { safe } from "@/lib/safe";
import Submit from "./Submit";
const when = (s: string) => new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(s));
type P = { id: string; seen: string; state: ReturnType<typeof saleState>; points: Point[]; approval: Approval | null; log: Log[] };
export default function SaleCard({ id, seen, state: s, points, approval, log }: P) {
  const [r, run] = useActionState<Result, FormData>(safe(async (x, f) => f.get("do") === "stop" ? stopSale(x, f) : approveSale(x, f)), {});
  return <section className="card stack" id="sale"><div className="row between"><h2>판매 승인</h2><span className={`st ${s.tone}`}>{s.label}</span></div>
    {s.step === "again" && <p className="note bad">{approval ? "승인한 뒤에 기준에 맞지 않게 됐습니다. 판매를 멈추거나 아래를 고쳐 주십시오." : "승인한 뒤에 내용이 바뀌어 승인을 풀었습니다. 다시 보고 승인해 주십시오."}</p>}
    <div className="points">{points.map((p) => <a key={p.name} href={p.to}><b>{p.name}</b><span className="mute">{p.say}</span><span className={`st ${p.ok ? "" : "warn"}`}>{p.ok ? "확인" : "남음"}</span></a>)}</div>
    {approval ? <><p>{when(approval.at)}에 {approval.by} 님이 승인했습니다.</p><form action={run}><input type="hidden" name="id" value={id} /><input type="hidden" name="do" value="stop" /><Submit className="btn wide" busy="멈추는 중">판매 멈추기</Submit></form></>
      : <form action={run} className="stack"><input type="hidden" name="id" value={id} /><input type="hidden" name="seen" value={seen} />{s.lacks.length ? <><p>{s.lacks.map((x) => x.name).join(", ")} 확인을 끝내면 승인할 수 있습니다.</p><button className="btn main wide" disabled>확인했으며, 판매를 승인합니다</button></> : <><p>확인이 끝났습니다. 내용을 직접 본 뒤 승인해 주십시오.</p><Submit className="btn main wide" busy="승인하는 중">확인했으며, 판매를 승인합니다</Submit></>}</form>}
    {r.error && <p className="note bad" role="alert">{r.error}</p>}{r.ok && (approval ? r.did === "on" : r.did === "off" && s.step !== "again") && <p className="note" role="status">{r.ok}</p>}
    {log.length > 0 && <details><summary>기록 {log.length}개</summary><ul className="log">{[...log].reverse().map((l, i) => <li key={i}><b>{l.act}</b>{l.note && ` (${l.note})`}<br /><span className="mute">{when(l.at)}, {l.by}</span>{l.out?.map((t, n) => <p key={`o${n}`}>뺀 문장: {t}</p>)}{l.in?.map((t, n) => <p key={`i${n}`}>넣은 문장: {t}</p>)}</li>)}</ul></details>}
  </section>;
}
