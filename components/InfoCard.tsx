import type { Info } from "@/lib/info";
import { won } from "@/lib/calc";
/** 공급사가 도매매에 올린 제품 정보와 설명 */
export default function InfoCard({ info, photoOk, url }: { info: Info | null; photoOk: boolean; url: string }) {
  if (!info) return <p className="note warn">제품 정보를 받지 못했습니다. <a href={url} target="_blank" rel="noreferrer"><b>도매매에서 확인</b></a>하십시오.</p>;
  return <details className="info"><summary>공급사가 등록한 제품 정보와 설명</summary>
    {(info.facts.length > 0 || info.back) && <dl className="facts">{info.facts.map((f) => <div key={f.k} className="pair"><dt>{f.k}</dt><dd>{f.v}</dd></div>)}{info.back && <div className="pair"><dt>반품 배송비</dt><dd>{won(info.back)}</dd></div>}</dl>}
    <h3>설명</h3>{info.text ? <p className="long">{info.text}</p> : <p className="mute">{info.shots ? "설명이 사진으로만 되어 있습니다." : "등록된 설명이 없습니다."}</p>}
    {info.photos.length > 0 && <><p className="mute">설명 사진입니다. 아래로 넘겨 보고, 누르면 새 창에서 열립니다.</p><div className="shots" tabIndex={0} aria-label="설명 사진">{info.photos.map((s, i) => <a key={s} href={s} target="_blank" rel="noreferrer"><img src={s} alt={`공급사 설명 사진 ${i + 1}`} loading="lazy" referrerPolicy="no-referrer" /></a>)}</div></>}
    <p className={photoOk ? "mute" : "note warn"}>사진 사용: {info.license || (photoOk ? "공급사가 허용했습니다." : "공급사가 허용하지 않았습니다.")}</p>
    <a className="link" href={url} target="_blank" rel="noreferrer">도매매에서 전체 보기</a></details>;
}
