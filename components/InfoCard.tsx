import RefreshInfo from "./RefreshInfo";
import type { Info } from "@/lib/info";
import { won } from "@/lib/calc";
/** 공급사가 도매매에 올린 제품 정보와 설명 */
export default function InfoCard({ id, info, photoOk, url }: { id: string; info: Info | null; photoOk: boolean; url: string }) {
  if (!info) return <div className="note warn tight"><p>제품 정보를 받지 못했습니다.</p><RefreshInfo id={id} /></div>;
  return <details className="info"><summary>공급사가 등록한 제품 정보와 설명{info.photos.length > 0 && ` (사진 ${info.photos.length}장)`}</summary>
    {(info.facts.length > 0 || info.back) && <dl className="facts">{info.facts.map((f) => <div key={f.k} className="pair"><dt>{f.k}</dt><dd>{f.v}</dd></div>)}{info.back && <div className="pair"><dt>반품 배송비</dt><dd>{won(info.back)}</dd></div>}</dl>}
    <h3>설명</h3>{info.text ? <p className="long">{info.text}</p> : <p className="mute">{info.shots ? "설명이 사진으로만 되어 있습니다." : "등록된 설명이 없습니다."}</p>}
    {info.photos.length > 0 && <><p className="mute">설명 사진입니다. 아래로 넘겨 보고, 누르면 새 창에서 열립니다.</p><div className="shots" tabIndex={0} aria-label="설명 사진">{info.photos.map((s, i) => <a key={s} href={`/api/shot/${id}/${i}`} target="_blank"><img src={`/api/shot/${id}/${i}`} alt={`공급사 설명 사진 ${i + 1}`} loading="lazy" /></a>)}</div></>}
    <p className={photoOk ? "mute" : "note warn"}>사진 사용: {info.license || (photoOk ? "공급사가 허용했습니다." : "공급사가 허용하지 않았습니다.")}</p>
    <a className="link" href={url} target="_blank" rel="noreferrer">도매매에서 전체 보기</a><RefreshInfo id={id} /></details>;
}
