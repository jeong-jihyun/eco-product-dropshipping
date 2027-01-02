"use client";
import { useEffect, useState } from "react";
import { drawPages } from "@/lib/draw";
import type { Node } from "@/lib/page";
/** 편집한 글과 사진을 그림으로 만들어 내려받는다. 그림은 이 기기에서 만들고 어디에도 보내지 않는다. */
export default function PageImages({ name, doc }: { name: string; doc: string }) {
  const [list, setList] = useState<{ url: string; file: File }[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => () => list.forEach((x) => URL.revokeObjectURL(x.url)), [list]);
  useEffect(() => { setList([]); }, [doc]);
  const title = name.replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 40) || "상품";
  const make = async () => { setBusy(true); setErr(""); try { setList((await drawPages(JSON.parse(doc) as Node)).map((b, i) => { const file = new File([b], `${title} 상세 ${i + 1}.jpg`, { type: "image/jpeg" }); return { file, url: URL.createObjectURL(file) }; })); } catch (e) { setErr(e instanceof Error && e.message === "photo" ? "불러오지 못한 사진이 있어 이미지를 만들지 못했습니다. 판매 글에서 그 사진을 지우거나 바꾸고 다시 해 주십시오." : "이미지를 만들지 못했습니다. 잠시 뒤에 다시 해 주십시오."); } setBusy(false); };
  return <div className="tight" id="images"><button type="button" className="btn soft wide" disabled={busy} onClick={make}>{busy ? "이미지를 만드는 중" : "상세 이미지 만들기"}</button>
    {err && <p className="note bad" role="alert">{err}</p>}
    {list.length > 0 && <><p className="note" role="status">{list.length}장을 만들었습니다. 번호 순서대로 저장하여 판매처의 상세 설명에 올리십시오.</p><div className="outs">{list.map((x, i) => <a key={x.url} href={x.url} download={x.file.name} aria-label={`상세 이미지 ${i + 1} 저장`}><img src={x.url} alt="" /><b>{i + 1}번 저장</b></a>)}</div></>}</div>;
}
