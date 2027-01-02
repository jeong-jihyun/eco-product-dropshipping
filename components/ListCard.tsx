"use client";
import { useActionState } from "react";
import { listSale, type Result } from "@/app/actions";
import { won } from "@/lib/calc";
import { safe } from "@/lib/safe";
import CopyButton from "./CopyButton";
import PageImages from "./PageImages";
import Submit from "./Submit";
type P = { id: string; name: string; doc: string; text: string; price: number; photo: string; photoOk: boolean; listed: string | null };
/** 승인한 뒤 판매처에 옮겨 적을 내용 */
export default function ListCard({ id, name, doc, text, price, photo, photoOk, listed }: P) {
  const [r, run] = useActionState<Result, FormData>(safe(listSale), {});
  return <section className="card stack" id="list"><div className="row between"><h2>판매처에 올리기</h2><span className={`st ${listed ? "" : "warn"}`}>{listed ? "올림" : "올리기 전"}</span></div>
    <p>{listed ? "판매처에 올린 상품입니다. 글이나 가격을 바꾸면 판매처의 내용도 동일하게 수정하십시오." : "초록선반에서는 상품이 판매되지 않습니다. 스마트스토어 등 판매처에 아래 내용을 직접 등록하십시오."}</p>
    <PageImages name={name} doc={doc} />
    <CopyButton text={text} label="글만 복사" done="글을 복사했습니다. 판매처에 붙여 넣으십시오." /><CopyButton text={String(price)} label={`판매가 ${won(price)} 복사`} done="판매가를 복사했습니다." />
    {photoOk ? photo && <a className="btn wide" href={photo} target="_blank" rel="noreferrer">상품 대표 사진 열기</a> : <p className="note warn">공급사가 사진 사용을 허용하지 않았습니다. 직접 촬영한 사진을 사용하십시오.</p>}
    {!listed && <form action={run}><input type="hidden" name="id" value={id} /><Submit className="btn main wide" busy="저장하는 중">판매처에 올렸습니다</Submit></form>}
    {r.error && <p className="note bad" role="alert">{r.error}</p>}</section>;
}
