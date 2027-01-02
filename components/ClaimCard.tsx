"use client";
import dynamic from "next/dynamic";
import { useActionState, useRef, useState } from "react";
import { checkClaim, cutClaim, proveClaim, type Result } from "@/app/actions";
import { MAX_TEXT, type Hit } from "@/lib/claim";
import { safe } from "@/lib/safe";
import type { State } from "./Editor";
import Submit from "./Submit";
const Editor = dynamic(() => import("./Editor"), { ssr: false, loading: () => <div className="edit wait"><p className="mute">편집기를 준비하고 있습니다.</p></div> });
type P = { id: string; doc: string; saved: boolean; shots: number; blocked: boolean; hits: Hit[]; noCert: boolean };
export default function ClaimCard({ id, doc, saved, shots, blocked, hits, noCert }: P) {
  const api = useRef<(() => string) | null>(null), [s, setS] = useState<State | null>(null);
  const [r, run, wait] = useActionState<Result, FormData>(safe(async (s, f) => { const k = f.get("do"); return k === "cut" ? cutClaim(s, f) : k === "prove" ? proveClaim(s, f) : checkClaim(s, f); }), {});
  const dirty = saved && !!s?.dirty, left = hits.filter((h) => !h.doc).length;
  return <section className="card stack" id="claim"><div className="row between"><h2>상세페이지 편집</h2><span className={`st ${!saved || left ? "warn" : ""}`}>{!saved ? "점검 전" : left ? `${left}곳 확인` : "점검 끝남"}</span></div>
    <p>{saved ? "글과 사진을 고칠 수 있습니다. 사진을 누르면 자르기와 순서 바꾸기가 나옵니다." : "공급사의 제품 정보로 미리 채웠습니다. 글을 고치고, 사진을 눌러 자르거나 순서를 바꾸십시오."}</p>
    <Editor id={id} doc={doc} saved={saved} shots={shots} blocked={blocked} locked={wait} api={api} onState={setS} />
    <form action={(f) => { f.set("doc", api.current?.() ?? ""); run(f); }} className="stack"><input type="hidden" name="id" value={id} />
      {s && <p className={s.count > MAX_TEXT ? "err" : "mute"}>글 {s.count.toLocaleString("ko-KR")}자 / {MAX_TEXT.toLocaleString("ko-KR")}자, 사진 {s.shots}장</p>}
      {s?.busy ? <button type="button" className="btn main wide" disabled>사진을 올리는 중</button> : <Submit className="btn main wide" busy="저장하는 중">저장하고 문구 점검</Submit>}</form>
    {r.error && <p className="note bad" role="alert">{r.error}</p>}{r.ok && !dirty && <p className="note" role="status">{r.ok}</p>}
    {dirty ? <p className="note warn">고친 내용은 아직 저장하지 않았습니다. &apos;저장하고 문구 점검&apos;을 눌러 주십시오.</p> : saved && (hits.length
      ? <><p><b>{left ? `근거가 필요한 표현 ${left}곳` : "찾은 표현에 모두 근거가 있습니다"}</b></p><div className="hits">{hits.map((h) => <One key={`${h.at}-${h.word}-${h.doc ?? ""}`} id={id} h={h} run={run} noCert={noCert} />)}</div></>
      : <p>근거가 필요한 표현을 찾지 못했습니다.</p>)}
    {!!s?.shots && <p className="note warn">사진 속 글자는 점검하지 못합니다. 사진에 &apos;친환경&apos;, &apos;무독성&apos; 같은 표현이 있으면 그 부분을 자르거나 지우십시오.</p>}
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
