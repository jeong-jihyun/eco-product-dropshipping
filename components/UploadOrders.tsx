"use client";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { importOrders } from "@/app/orders/actions";
import { COLS, findHead, lacks, MARKETS, readLines, type Col, type Head, type Market } from "@/lib/order";
type Got = { rows: string[][]; head: Head };
const WHY = { locked: "", wrong: "비밀번호가 맞지 않습니다. 파일을 내려받을 때 정한 비밀번호인지 확인하십시오.", unknown: "이 파일은 열지 못합니다. 엑셀에서 연 뒤 '.xlsx' 형식으로 저장하여 다시 올려 주십시오." };
const keep = (row: string[]) => `gs-cols:${row.join("|").slice(0, 2000)}`;
export default function UploadOrders() {
  const go = useRouter(), bytes = useRef<Uint8Array | null>(null), [name, setName] = useState(""), [lock, setLock] = useState(false), [pw, setPw] = useState(""), [busy, setBusy] = useState(""), [err, setErr] = useState(""), [got, setGot] = useState<Got | null>(null), [all, setAll] = useState(false);
  const read = useMemo(() => got && !got.head.lack.length ? readLines(got.rows, got.head) : null, [got]);
  const open = async (key: string) => {
    if (!bytes.current) return;
    setBusy("파일을 여는 중"); setErr(""); await new Promise((r) => setTimeout(r, 30));
    try {
      const { openBook, tables } = await import("@/lib/book"), list = tables(openBook(bytes.current, key)).flatMap((t) => { const head = findHead(t.rows); return head ? [{ rows: t.rows, head }] : []; }).sort((a, b) => Object.keys(b.head.map).length - Object.keys(a.head.map).length)[0];
      if (!list) setErr("주문 표를 찾지 못했습니다. 판매처에서 내려받은 주문 파일인지 확인하십시오.");
      else { try { const old = localStorage.getItem(keep(list.rows[list.head.at])); if (old) { const o = JSON.parse(old); list.head = { ...list.head, map: o.map, market: o.market, lack: lacks(o.map) }; } } catch { /* 기억이 없어도 된다 */ } setGot(list); setAll(list.head.lack.length > 0); setLock(false); setPw(""); }
    } catch (e) { const k = (e as { kind?: keyof typeof WHY }).kind ?? "unknown"; if (k !== "unknown") setLock(true); setErr(WHY[k]); }
    setBusy("");
  };
  const pick = async (f?: File) => {
    setGot(null); setErr(""); setLock(false); setPw(""); setName(f?.name ?? ""); bytes.current = null; if (!f) return;
    if (f.size > 10 * 1024 * 1024) return setErr("10MB보다 작은 파일을 올려 주십시오. 기간을 나누어 내려받으면 작아집니다.");
    bytes.current = new Uint8Array(await f.arrayBuffer()); await open("");
  };
  const turn = (h: Partial<Head>) => setGot((g) => { if (!g) return g; const head = { ...g.head, ...h }; head.lack = lacks(head.map); return { ...g, head }; });
  const save = async () => {
    if (!got || !read?.lines.length) return;
    setBusy("저장하는 중"); setErr("");
    const r = await importOrders(got.head.market, JSON.stringify(read.lines)).catch(() => ({ error: "연결이 끊겨 저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주십시오." }));
    if ("error" in r) { setErr(r.error); setBusy(""); return; }
    try { localStorage.setItem(keep(got.rows[got.head.at]), JSON.stringify({ map: got.head.map, market: got.head.market })); } catch { /* 기억하지 못해도 된다 */ }
    if (!r.added) { setErr("모두 이미 올린 주문입니다. 새로 저장한 주문은 없습니다."); setBusy(""); return; }
    go.push(`/orders/check?added=${r.added}&old=${r.old}&off=${read.off}`);
  };
  const row = got?.rows[got.head.at] ?? [], first = got?.rows[got.head.at + 1] ?? [], people = new Set(read?.lines.map((l) => l.no)).size;
  return <section className="card stack" id="upload"><div className="row">{Object.entries(MARKETS).filter(([k]) => k !== "etc").map(([k, n]) => <span key={k} className="st">{n}</span>)}</div>
    <label>주문 엑셀<input type="file" accept=".xlsx,.xls,.csv" disabled={!!busy} onChange={(e) => void pick(e.target.files?.[0])} /></label>
    <p className="mute">파일은 이 기기에서 엽니다. 읽은 주문만 저장하며, 손님의 이름과 연락처, 주소는 암호로 잠급니다.</p>
    {lock && <form className="stack" onSubmit={(e) => { e.preventDefault(); if (pw) void open(pw); }}><p className="note warn">비밀번호가 걸린 파일입니다. 판매처에서 내려받을 때 정한 비밀번호를 입력하십시오.</p><label>파일 비밀번호<input type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} value={pw} onChange={(e) => setPw(e.target.value)} /></label><p className="mute">비밀번호는 저장하지 않고 서버로 보내지 않습니다.</p><button className="btn main wide" disabled={!!busy || !pw}>{busy || "파일 열기"}</button></form>}
    {busy && !lock && <p className="note" role="status">{busy}</p>}{err && <p className="note bad" role="alert">{err}</p>}
    {got && <div className="stack"><label>판매처<select value={got.head.market} onChange={(e) => turn({ market: e.target.value as Market })}>{Object.entries(MARKETS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      {got.head.lack.length > 0 && <p className="note warn">찾지 못한 칸이 있습니다: <b>{got.head.lack.join(", ")}</b>. 아래에서 파일의 어느 열인지 골라 주십시오.</p>}
      <details open={all} onToggle={(e) => setAll(e.currentTarget.open)}><summary>파일의 열 맞추기</summary><div className="cols">{COLS.map(([k, n, must]) => <label key={k}>{n}{must ? "" : " (없어도 됨)"}<select aria-label={n} value={got.head.map[k] ?? ""} aria-invalid={must && got.head.map[k] === undefined} onChange={(e) => { const map = { ...got.head.map }; if (e.target.value === "") delete map[k as Col]; else map[k as Col] = Number(e.target.value); turn({ map }); }}><option value="">없음</option>{row.map((h, i) => (h || first[i]) && <option key={i} value={i}>{(h || `${i + 1}번째 열`).slice(0, 30)}{first[i] ? `: ${first[i].replace("\u0000", "").slice(0, 20)}` : ""}</option>)}</select></label>)}</div></details>
      {read && <><div className="sum"><div><span className="mute">주문</span><b>{people}건</b></div><div><span className="mute">상품</span><b>{read.lines.length}줄</b></div><div><span className="mute">취소로 뺌</span><b>{read.off}줄</b></div></div>
        {read.bad.length > 0 && <div className="note warn tight"><p><b>읽지 못한 줄이 {read.bad.length}개 있습니다. 나머지만 저장합니다.</b></p>{read.bad.slice(0, 5).map((b) => <p key={b.row}>{b.row}번째 줄: {b.why}</p>)}{read.bad.length > 5 && <p>그 밖에 {read.bad.length - 5}줄</p>}</div>}
        {read.lines[0] && <dl className="facts">{[["첫 주문", read.lines[0].no], ["상품", `${read.lines[0].title} ${read.lines[0].qty}개`], ["옵션", read.lines[0].option || "없음"], ["받는 사람", read.lines[0].who.name], ["전화번호", read.lines[0].who.tel], ["주소", `${read.lines[0].who.zip} ${read.lines[0].who.addr}`]].map(([a, b]) => <div key={a} className="pair"><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
        <p className="mute">첫 주문이 파일의 내용과 같은지 확인한 뒤 저장하십시오.</p>
        <button type="button" className="btn main wide" disabled={!!busy || !read.lines.length} onClick={() => void save()}>{busy || `주문 ${people}건 저장하기`}</button></>}</div>}
    {name && !got && !lock && !busy && !err && <p className="mute">{name}</p>}</section>;
}
