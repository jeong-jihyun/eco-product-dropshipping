"use client";
import { useRef, useState } from "react";
import { dropForm, putForm, sendOrders } from "@/app/orders/actions";
import { cellOf, FILL, guessForm, PLAIN, plainRow, type Form, type Out } from "@/lib/order";
import Submit from "./Submit";
type B = { supplier: string; ids: string[]; rows: Out[] };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
function down(b: Uint8Array, name: string) { const u = URL.createObjectURL(new Blob([b as BlobPart], { type: "application/octet-stream" })), a = document.createElement("a"); a.href = u; a.download = name.replace(/[\\/:*?"<>|]/g, " "); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
export default function SheetCard({ boxes, form, demo }: { demo: boolean; boxes: B[]; form: (Form & { name: string; ext: string }) | null }) {
  const sup = [...new Set(boxes.map((b) => b.supplier))], [kind, setKind] = useState(demo || !form ? sup[0] : ""), [got, setGot] = useState(false), [msg, setMsg] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [edit, setEdit] = useState(false);
  const list = kind ? boxes.filter((b) => b.supplier === kind) : boxes, rows = list.flatMap((b) => b.rows), bulk = !kind, ready = !bulk || (form && !edit), noItem = rows.filter((r) => !r.item).length;
  const head = bulk && form ? form.names.map((n, i) => n || `${i + 1}번째 열`) : PLAIN, cells = rows.map((r) => bulk && form ? form.cols.map((c) => cellOf(c, r)) : plainRow(r));
  const get = async () => {
    setBusy(true); setErr(""); setMsg("");
    try {
      const { fillBook, newBook } = await import("@/lib/book");
      if (bulk && form) { const r = await fetch("/api/form", { cache: "no-store" }); if (!r.ok) throw new Error("form"); down(fillBook(new Uint8Array(await r.arrayBuffer()), form.sheet, form.start, cells, form.ext), `도매꾹 일괄주문 ${today()}.${form.ext}`); }
      else down(newBook(PLAIN, cells), `발주서 ${kind} ${today()}.xlsx`);
      setMsg(bulk ? "엑셀을 저장했습니다. 도매꾹의 일괄엑셀주문에 올린 뒤, 도매꾹 화면의 상품과 옵션, 금액을 확인하고 결제하십시오." : "엑셀을 저장했습니다. 손님의 정보가 들어 있으므로 해당 공급사에만 보내십시오."); setGot(true);
    } catch { setErr("엑셀을 만들지 못했습니다. 인터넷 연결을 확인하거나 양식을 다시 등록해 주십시오."); }
    setBusy(false);
  };
  const say = (k: string) => { setKind(k); setMsg(""); setErr(""); };
  return <section className="stack" id="sheet"><div className="seg" role="group" aria-label="발주서 종류"><button type="button" aria-pressed={bulk} onClick={() => say("")}>도매꾹 일괄주문용</button><button type="button" aria-pressed={!bulk} onClick={() => say(sup[0])}>공급사별</button></div>
    {!bulk && <div className="row">{sup.map((s) => <button type="button" key={s} className={`btn sm ${s === kind ? "soft" : ""}`} aria-pressed={s === kind} onClick={() => say(s)}>{s} {boxes.filter((b) => b.supplier === s).length}상자</button>)}</div>}
    {bulk && (!form || edit) && <FormSetup onDone={() => setEdit(false)} cancel={form ? () => setEdit(false) : undefined} />}
    {bulk && form && !edit && <div className="note tight"><p>등록한 양식 <b>{form.name}</b>에 맞춰 채웠습니다.</p><div className="row"><button type="button" className="btn sm" onClick={() => setEdit(true)}>양식 바꾸기</button><form action={dropForm}><Submit className="btn sm" busy="지우는 중">양식 지우기</Submit></form></div></div>}
    {ready && <>{bulk && noItem > 0 && <p className="note warn">도매꾹 상품번호가 없는 상품이 {noItem}줄 있습니다. 연습용 상품은 도매꾹에서 주문할 수 없습니다.</p>}
      <div className="sheet" tabIndex={0} role="region" aria-label="발주서 미리 보기"><table><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{cells.slice(0, 30).map((r, y) => <tr key={y}>{head.map((_, x) => <td key={x}>{r[x]}</td>)}</tr>)}</tbody></table></div>{cells.length > 30 && <p className="mute">앞 30줄만 보입니다. 엑셀에는 {cells.length}줄이 모두 들어갑니다.</p>}
      <button type="button" className={`btn main wide ${demo && !got ? "here" : ""}`} disabled={busy} onClick={() => void get()}>{busy ? "만드는 중" : "엑셀로 받기"}</button>{msg && <p className="note" role="status">{msg}</p>}
      <form action={sendOrders} className="stack"><input type="hidden" name="boxes" value={list.map((b) => b.ids.join(",")).join(";")} /><Submit className={`btn wide ${demo && got ? "here" : ""}`} busy="표시하는 중">{bulk ? "도매꾹에 발주했습니다" : `${kind}에 발주했습니다`}</Submit></form>
      <p className="mute">앱이 공급사에 주문하거나 결제하지 않습니다. 발주를 마친 뒤에 눌러 표시합니다.</p></>}
    {err && <p className="note bad" role="alert">{err}</p>}</section>;
}
function FormSetup({ onDone, cancel }: { onDone: () => void; cancel?: () => void }) {
  const file = useRef<File | null>(null), [form, setForm] = useState<Form | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    setForm(null); setErr(""); file.current = f ?? null; if (!f) return;
    if (f.size > 2 * 1024 * 1024) return setErr("2MB보다 작은 엑셀 양식을 골라 주십시오.");
    try { const { openBook, tables } = await import("@/lib/book"), g = guessForm(tables(openBook(new Uint8Array(await f.arrayBuffer())))); if (g) setForm(g); else setErr("양식의 머리글을 찾지 못했습니다. 도매꾹에서 받은 빈 주문 양식인지 확인하십시오."); } catch { setErr("이 파일은 열지 못합니다. 비밀번호를 풀고 '.xlsx' 형식으로 저장하여 다시 올려 주십시오."); }
  };
  const save = async () => { if (!form || !file.current) return; setBusy(true); setErr(""); const d = new FormData(); d.set("form", JSON.stringify(form)); d.set("file", file.current); const r = await putForm(d).catch(() => ({ error: "연결이 끊겨 저장하지 못했습니다. 다시 눌러 주십시오." })); setBusy(false); if (r.error) setErr(r.error); else onDone(); };
  const set = (i: number, v: string) => setForm((f) => f && { ...f, cols: f.cols.map((c, j) => j === i ? v : c) });
  return <section className="ord need" id="form"><h2>도매꾹 양식을 한 번 등록해 주십시오</h2><p>도매꾹에서 받은 빈 일괄주문 양식을 올리면 그 열에 맞춰 채웁니다. 도매꾹이 양식을 바꾸면 다시 올립니다.</p>
    <label>도매꾹 빈 양식<input type="file" accept=".xlsx,.xls,.csv" disabled={busy} onChange={(e) => void pick(e.target.files?.[0])} /></label>{!form && <p className="mute">연습할 때는 <a className="link" href="/sample/form.xlsx" download="예시_도매꾹_양식.xlsx">예시 양식 내려받기</a>를 눌러 받은 파일을 올리십시오.</p>}
    {form && <><p><b>열마다 넣을 내용을 확인해 주십시오.</b></p><div className="cols">{form.names.map((n, i) => { const c = form.cols[i], fixed = c.startsWith("="); return <div key={i} className="tight"><label>{n || `${i + 1}번째 열`}<select value={fixed ? "=" : c} onChange={(e) => set(i, e.target.value)}><option value="">비워 두기</option>{FILL.map(([k, t]) => <option key={k} value={k}>{t}</option>)}<option value="=">늘 같은 글자</option></select></label>{fixed && <label>넣을 글자<input value={c.slice(1)} maxLength={59} onChange={(e) => set(i, "=" + e.target.value)} /></label>}</div>; })}</div>
      <label>주문을 넣기 시작할 줄<input inputMode="numeric" value={form.start + 1 || ""} onChange={(e) => setForm({ ...form, start: Math.min(99, Number(e.target.value.replace(/\D/g, "")) - 1) })} /></label><p className="mute">이 줄부터 아래에 있던 예시는 지우고 주문을 넣습니다.</p>
      <div className="row"><button type="button" className="btn main" disabled={busy} onClick={() => void save()}>{busy ? "등록하는 중" : "이대로 등록"}</button></div></>}
    {cancel && <button type="button" className="btn sm" onClick={cancel}>그만두기</button>}{err && <p className="note bad" role="alert">{err}</p>}</section>;
}
