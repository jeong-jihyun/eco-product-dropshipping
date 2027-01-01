"use client";
import { useActionState, useState } from "react";
import { checkClaim, cutClaim, proveClaim, type Result } from "@/app/actions";
import type { Hit } from "@/lib/claim";
import { safe } from "@/lib/safe";
import Submit from "./Submit";
type P = { id: string; draft: string; text: string | null; hits: Hit[]; noCert: boolean };
export default function ClaimCard({ id, draft, text, hits, noCert }: P) {
  const [v, setV] = useState(text ?? draft), [seen, setSeen] = useState(text);
  /** 저장된 글이 바뀌면(점검, 문장 지우기) 글 칸도 맞춘다. */
  if (seen !== text) { setSeen(text); setV(text ?? draft); }
  const [r, run] = useActionState<Result, FormData>(safe(async (s, f) => { const k = f.get("do"); return k === "cut" ? cutClaim(s, f) : k === "prove" ? proveClaim(s, f) : checkClaim(s, f); }), {});
  const dirty = text !== null && v.trim() !== text, open = hits.filter((h) => !h.doc).length;
  return <section className="card stack" id="claim"><div className="row between"><h2>상세페이지 문구</h2><span className={`st ${text === null || open ? "warn" : ""}`}>{text === null ? "점검 전" : open ? `${open}곳 확인` : "점검 끝남"}</span></div>
    {text === null && <p>공급사의 제품 정보로 글을 미리 채웠습니다. 읽어 보고 필요한 부분을 고치십시오.</p>}
    <form action={run} className="stack"><input type="hidden" name="id" value={id} /><label>판매처에 올릴 글<textarea name="text" value={v} maxLength={3000} onChange={(e) => setV(e.target.value)} /></label>
      <p className="mute">제목과 설명을 모두 넣어 주십시오. 근거가 필요한 환경 표현을 찾아 드립니다.</p><Submit className="btn main wide" busy="점검하는 중">문구 점검</Submit></form>
    {r.error && <p className="note bad" role="alert">{r.error}</p>}{r.ok && !dirty && <p className="note" role="status">{r.ok}</p>}
    {dirty ? <p className="note warn">고친 글은 아직 점검하지 않았습니다. 문구 점검을 눌러 주십시오.</p> : text !== null && (hits.length
      ? <><p><b>{open ? `근거가 필요한 표현 ${open}곳` : "찾은 표현에 모두 근거가 있습니다"}</b></p><div className="hits">{hits.map((h) => <One key={`${h.at}-${h.word}-${h.doc ?? ""}`} id={id} h={h} run={run} noCert={noCert} />)}</div></>
      : <p>근거가 필요한 표현을 찾지 못했습니다.</p>)}
    <p className="mute">정해 둔 표현만 찾습니다. 놓치는 표현이 있을 수 있고, 법에 맞는지 판정하지 않습니다.</p></section>;
}
function One({ id, h, run, noCert }: { id: string; h: Hit; run: (f: FormData) => void; noCert: boolean }) {
  const [doc, setDoc] = useState(""), i = h.sentence.indexOf(h.word);
  const same = <><input type="hidden" name="id" value={id} /><input type="hidden" name="word" value={h.word} /><input type="hidden" name="sentence" value={h.sentence} /></>;
  return <div className={`hit ${h.doc ? "done" : ""}`}><div className="row between"><b>{h.word}</b><span className={`st ${h.doc ? "" : "warn"}`}>{h.doc ? "근거 있음" : h.kind}</span></div>
    <q>{h.sentence.slice(0, i)}<mark>{h.word}</mark>{h.sentence.slice(i + h.word.length)}</q>
    {h.doc ? <><p>근거: {h.doc}</p><form action={run}>{same}<input type="hidden" name="do" value="prove" /><input type="hidden" name="off" value="1" /><Submit className="btn sm" busy="지우는 중" label={`${h.word} 근거 지우기`}>근거 지우기</Submit></form></>
      : <><p>{h.why}</p>{h.kind === "인증 마크" && noCert && <p className="note warn">이 상품에는 확인한 환경표지 인증이 없습니다.</p>}
        <form action={run} className="tight">{same}<input type="hidden" name="do" value="prove" /><label>근거 자료 이름이나 문서번호<input name="doc" value={doc} onChange={(e) => setDoc(e.target.value)} maxLength={100} autoComplete="off" /></label><p className="mute">필요한 자료: {h.need}</p><div className="row"><Submit className="btn sm soft" busy="저장하는 중" label={`${h.word} 근거 저장`}>근거 저장</Submit></div></form>
        <form action={run}>{same}<input type="hidden" name="do" value="cut" /><Submit className="btn sm" busy="지우는 중" label={`${h.word} 문장 지우기`}>이 문장 지우기</Submit></form></>}</div>;
}
