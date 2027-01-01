"use client";
import { useActionState, useRef, useState, type ReactNode } from "react";
import { dropCertFile, lookCert, markCert, pickCert, recheckCert, uploadCert, writeCert, writeEnd, type Look, type Result } from "@/app/actions";
import type { Cert, CertFile, State } from "@/lib/cert";
import { safe } from "@/lib/safe";
import Submit from "./Submit";
type P = { id: string; name: string; supplier: string; cert: Cert | null; file: CertFile | null; state: State };
const Say = ({ r }: { r: Result }) => <>{r.error && <p className="note bad" role="alert">{r.error}</p>}{r.ok && <p className="note" role="status">{r.ok}</p>}</>;
const date = (s?: string) => s ? s.replace(/-/g, ".") : "";

export default function CertCard(p: P) {
  const { cert: c, state: s } = p;
  return <section className="card stack" id="cert"><div className="row between"><h2>환경표지 인증</h2><span className={`st ${s.tone}`}>{s.label}</span></div>
    {!c ? <Find {...p} /> : c.mode === "none" ? <><p>인증 없이 파는 상품으로 정했습니다. 상세페이지에 인증 표시를 쓰지 마십시오.</p><Mark id={p.id} mode="reset">인증번호 넣기</Mark></>
      : c.mode === "diff" ? <><p>조회한 인증{c.no && ` ${c.no}`}은 이 상품의 것이 아닙니다. 공급사에 맞는 번호를 물어보십시오.</p><Mark id={p.id} mode="reset">다시 조회하기</Mark></> : <Has {...p} c={c} />}
    <Paper {...p} /></section>;
}
function Mark({ id, mode, q = "", children }: { id: string; mode: string; q?: string; children: ReactNode }) {
  const [r, run] = useActionState<Result, FormData>(safe(markCert), {});
  return <form action={run}><input type="hidden" name="id" value={id} /><input type="hidden" name="mode" value={mode} /><input type="hidden" name="q" value={q} /><Submit className="btn sm" busy="바꾸는 중">{children}</Submit>{r.error && <Say r={r} />}</form>;
}
function Find(p: P) {
  const [look, run] = useActionState<Look, FormData>(safe(lookCert), {}), [q, setQ] = useState(""), [picked, pick] = useActionState<Result, FormData>(safe(pickCert), {});
  return <>
    <form action={run} className="find"><input type="hidden" name="id" value={p.id} /><label>인증번호나 제품 이름<input name="q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={60} autoComplete="off" placeholder="공급사가 알려 준 번호" /></label><Submit busy="조회 중">조회</Submit></form>
    {look.error && <p className="note warn" role="alert">{look.error}</p>}
    {look.items && !look.items.length && <p className="note warn" role="status">조회되는 인증이 없습니다. 번호를 다시 확인하거나 공급사에 물어보십시오.</p>}
    {!!look.items?.length && <div className="stack"><p role="status"><b>내 상품과 같은 제품을 골라 주십시오.</b> 업체, 모델, 용량까지 같은지 보십시오.</p>
      <div className="note">내 상품: {p.name}<br />공급사: {p.supplier}</div>
      <div className="picks">{look.items.map((m, i) => <form key={i} action={pick}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="q" value={look.q} /><input type="hidden" name="key" value={m.key} /><input type="hidden" name="model" value={m.model} />
        <div><b>{m.model || m.name}</b><p className="mute">{[m.model && m.name, m.company, m.no && `인증 ${m.no}`, m.end && `${date(m.end)}까지`, m.status !== "인증" && m.status].filter(Boolean).join(", ")}</p></div><Submit className="btn sm" busy="저장 중" label={`${m.model || m.name} 같은 제품`}>이 제품 선택</Submit></form>)}</div>
      {look.total! > look.items.length && <p className="mute">모두 {look.total}개 중 {look.items.length}개만 보입니다. 인증번호로 조회하면 더 정확합니다.</p>}
      <Say r={picked} /><Mark id={p.id} mode="diff" q={look.q}>같은 제품이 없습니다</Mark></div>}
    <Write id={p.id} /><Mark id={p.id} mode="none">인증 없이 팔기</Mark></>;
}
function Write({ id }: { id: string }) {
  const [r, run] = useActionState<Result, FormData>(safe(writeCert), {}), [v, setV] = useState({ no: "", name: "", company: "", end: "" });
  const field = (k: keyof typeof v, label: string, type = "text") => <label>{label}<input name={k} type={type} value={v[k]} maxLength={type === "text" ? 100 : undefined} autoComplete="off" aria-invalid={!!r.errors?.[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />{r.errors?.[k] && <span className="err">{r.errors[k]}</span>}</label>;
  return <details><summary>인증서 보고 직접 적기</summary><form action={run} className="stack"><input type="hidden" name="id" value={id} /><p className="mute">직접 적은 인증은 &apos;인증 확인됨&apos;으로 표시하지 않습니다.</p>{field("no", "인증번호")}{field("name", "인증서의 제품 이름")}{field("company", "인증 업체(선택)")}{field("end", "인증 종료일", "date")}<Say r={r} /><Submit busy="저장하는 중">인증 저장</Submit></form></details>;
}
function Has({ id, name, state, c }: P & { c: Cert }) {
  const [re, again] = useActionState<Result, FormData>(safe(recheckCert), {}), [en, saveEnd] = useActionState<Result, FormData>(safe(writeEnd), {}), [copied, setCopied] = useState("");
  const text = `안녕하십니까? ${name} 상품의 환경표지 인증(${c.no})${c.end ? `이 ${date(c.end)}에 끝나는 것으로 되어 있습니다` : "의 종료일을 확인하고 있습니다"}. 최신 인증서를 보내 주시기 바랍니다.`;
  return <><dl className="facts"><dt>인증번호</dt><dd>{c.no || "조회된 번호 없음"}</dd><dt>제품</dt><dd>{[c.name, c.model].filter(Boolean).join(", ")}</dd>{c.company && <><dt>업체</dt><dd>{c.company}</dd></>}{c.end && <><dt>종료일</dt><dd>{date(c.end)}{c.by === "api" && c.endBy === "me" && " (직접 입력)"}</dd></>}{c.checkedAt && <><dt>확인한 날</dt><dd>{date(new Date(Date.parse(c.checkedAt) + 9 * 36e5).toISOString().slice(0, 10))}</dd></>}</dl>
    {state.todo && <p className={`note ${state.tone}`}>{state.todo}</p>}
    {!c.end && <form action={saveEnd} className="find"><input type="hidden" name="id" value={id} /><label>인증 종료일<input type="date" name="end" aria-invalid={!!en.errors?.end} />{en.errors?.end && <span className="err">{en.errors.end}</span>}</label><Submit busy="저장 중">저장</Submit></form>}{en.error && <Say r={en} />}
    <div className="row">{state.todo && <button type="button" className="btn sm" onClick={async () => { try { await navigator.clipboard.writeText(text); setCopied("ok"); } catch { setCopied(text); } }}>요청 문구 복사</button>}
      {c.by === "api" && <form action={again}><input type="hidden" name="id" value={id} /><Submit className="btn sm" busy="조회 중">다시 조회</Submit></form>}<Mark id={id} mode="reset">다른 인증 넣기</Mark></div>
    {copied && <p className="note" role="status">{copied === "ok" ? "요청 문구를 복사했습니다. 공급사에 붙여 넣어 보내십시오." : copied}</p>}<Say r={re} /></>;
}
/** 휴대폰 사진은 커서 그대로 못 올린다. 긴 쪽 2400px JPG로 줄이고, 못 줄이면 원본을 보낸다. */
async function shrink(f: File): Promise<File> {
  if (!f.type.startsWith("image/") || f.size < 1.5e6) return f;
  try {
    const b = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(b.width, b.height)), c = document.createElement("canvas");
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.85));
    return out && out.size < f.size ? new File([out], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f;
  } catch { return f; }
}
function Paper({ id, file }: P) {
  const box = useRef<HTMLInputElement>(null);
  const [up, send] = useActionState<Result, FormData>(async (s, f) => {
    setLast("up"); const one = f.get("file"); if (!(one instanceof File) || !one.size) return { error: "파일을 골라 주십시오." };
    const small = await shrink(one); if (small.size > 4 * 1024 * 1024) return { error: "파일이 4MB보다 큽니다. 더 작은 파일로 올려 주십시오." };
    f.set("file", small); try { const r = await uploadCert(s, f); if (r.ok && box.current) box.current.value = ""; return r; } catch { return { error: "파일을 올리지 못했습니다. 인터넷 연결을 확인하고 다시 올려 주십시오." }; }
  }, {});
  const [gone, drop] = useActionState<Result, FormData>(safe(dropCertFile), {}), [ask, setAsk] = useState(false), [last, setLast] = useState<"up" | "gone">("up");
  return <div className="stack" style={{ borderTop: "1px solid var(--line)", paddingTop: 16 }}><h3>인증서 파일</h3>
    {file ? <><p>{file.name} <span className="mute">{file.size > 1e6 ? `${(file.size / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(file.size / 1024))}KB`}</span></p>
      {ask ? <div className="row"><form action={(f) => { setAsk(false); setLast("gone"); drop(f); }}><input type="hidden" name="id" value={id} /><Submit className="btn sm danger">파일 지우기</Submit></form><button type="button" className="btn sm" onClick={() => setAsk(false)}>그만두기</button></div>
        : <div className="row"><a className="btn sm" href={`/api/cert/${id}`} target="_blank" rel="noreferrer">열어 보기</a><button type="button" className="btn sm" onClick={() => setAsk(true)}>지우기</button></div>}</>
      : <p className="mute">공급사에게 받은 인증서를 보관하십시오. 본인만 열 수 있습니다.</p>}
    <form action={send} className="stack"><input type="hidden" name="id" value={id} /><label>{file ? "새 파일로 바꾸기" : "PDF나 사진(4MB까지)"}<input ref={box} type="file" name="file" accept="application/pdf,image/jpeg,image/png,image/webp" /></label><Submit className="btn sm soft" busy="올리는 중">{file ? "바꾸기" : "인증서 올리기"}</Submit></form>
    <Say r={last === "up" ? up : gone} /></div>;
}
