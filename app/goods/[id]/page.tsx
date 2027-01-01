import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removeProduct } from "@/app/actions";
import CertCard from "@/components/CertCard";
import ClaimCard from "@/components/ClaimCard";
import GuideBar from "@/components/GuideBar";
import PriceForm from "@/components/PriceForm";
import SaleCard from "@/components/SaleCard";
import Submit from "@/components/Submit";
import { won } from "@/lib/calc";
import { certState } from "@/lib/cert";
import { check } from "@/lib/claim";
import { src } from "@/lib/img";
import { points, saleState } from "@/lib/sale";
import { requireUser } from "@/lib/session";
import { getProduct, isProductId, sign } from "@/lib/store";
import { detail, isWholesaleId } from "@/lib/wholesale";
export const metadata: Metadata = { title: "상품 보기" };
export default async function Detail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; del?: string; g?: string }> }) {
  const { id } = await params, sp = await searchParams;
  if (!isProductId(id)) notFound();
  const u = await requireUser(`/goods/${id}`), p = await getProduct(u.id, id);
  if (!p) notFound();
  const real = isWholesaleId(id), live = real ? await detail(id).catch(() => null) : null;
  return (
    <div className={sp.g || sp.new ? "stack guided" : "stack"}>{(sp.g || sp.new) && <GuideBar step={sp.g ?? "pick"} p={p} u={u} />}<Link href="/goods" className="btn sm" style={{ justifySelf: "start" }}>상품 목록</Link>
      {sp.new && <p className="note" role="status">담았습니다. 공급가와 배송비를 채워 두었으니 판매가를 확인해 보십시오.</p>}
      {!real && <p className="note warn">1단계에서 담은 연습용 상품입니다. 실제 상품은 찾기에서 담아 주십시오.</p>}
      {live && !live.selling && <p className="note bad" role="alert">도매매에서 지금 판매하지 않는 상품입니다. 주문을 받기 전에 확인해 주십시오.</p>}
      {live?.selling && live.supply !== p.supply && <p className="note warn">도매매 공급가가 지금 {won(live.supply)}입니다. 저장한 공급가 {won(p.supply)}과 다릅니다. 아래 공급가를 고치고 저장해 주십시오.</p>}
      <div className="title"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><div><h1>{p.name}</h1><p className="mute">{p.supplier}</p></div></div>
      <div className="side stack"><div className="stack"><PriceForm id={p.id} price={p} min={u.minMargin} floor={p.minResale} />
          <ClaimCard id={p.id} name={p.name} text={p.claim?.text ?? null} hits={p.claim ? check(p.claim.text, p.claim.proofs) : []} noCert={p.cert?.mode !== "ok"} /></div>
        <div className="stack">
          <CertCard id={p.id} name={p.name} supplier={p.supplier} cert={p.cert ?? null} file={p.certFile ?? null} state={certState(p.cert, u.alertDays)} />
          <SaleCard id={p.id} seen={sign(p)} state={saleState(p, u.minMargin)} points={points(p, u.minMargin)} approval={p.approval ?? null} log={p.log ?? []} />
          <section className="card tight" id="supply"><h2>공급 조건</h2><dl className="facts"><dt>공급사</dt><dd>{p.supplier}</dd>{p.shipType && <><dt>배송비 방식</dt><dd>{p.shipType}</dd></>}<dt>묶음배송</dt><dd>{p.merge === "c" ? "조건이 맞으면 가능" : p.merge === "y" || p.merge === true ? "가능" : "안 됨"}</dd>{real && <><dt>상세 사진 쓰기</dt><dd>{p.photoOk ? "허용" : "허용 안 함"}</dd><dt>최저 판매가</dt><dd>{p.minResale ? won(p.minResale) : "정해진 값 없음"}</dd>{(p.unit ?? 1) > 1 && <><dt>주문 단위</dt><dd>{p.unit}개씩</dd></>}</>}</dl>
            {real && !p.photoOk && <p className="note warn">이 공급사는 상세 사진을 다른 곳에 쓰는 것을 허용하지 않습니다. 판매처에 올릴 사진은 직접 찍어 주십시오.</p>}
            {real && <a className="btn sm" style={{ justifySelf: "start" }} href={`https://domeme.domeggook.com/s/${id.slice(1)}`} target="_blank" rel="noreferrer">도매매에서 보기</a>}</section>
          <section className="card tight" id="remove"><h2>선반에서 빼기</h2>{sp.del ? <><p>이 상품과 저장한 가격, 판매 글, 승인 기록, 인증서 파일을 지우시겠습니까? 되돌릴 수 없습니다.</p><form action={removeProduct} className="row"><input type="hidden" name="id" value={p.id} /><Submit className="btn danger" busy="빼는 중">지우기</Submit><Link href={`/goods/${p.id}`} scroll={false} className="btn">그만두기</Link></form></> : <><p className="mute">저장한 가격, 글, 인증서도 함께 지워집니다.</p><Link href={`/goods/${p.id}?del=1#remove`} className="btn sm" style={{ justifySelf: "start" }}>이 상품 빼기</Link></>}</section>
        </div></div>
    </div>);
}
