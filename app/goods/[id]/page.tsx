import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removeProduct } from "@/app/actions";
import CertCard from "@/components/CertCard";
import ClaimCard from "@/components/ClaimCard";
import GuideBar from "@/components/GuideBar";
import InfoCard from "@/components/InfoCard";
import ListCard from "@/components/ListCard";
import PriceForm from "@/components/PriceForm";
import SaleCard from "@/components/SaleCard";
import Steps from "@/components/Steps";
import Submit from "@/components/Submit";
import { won } from "@/lib/calc";
import { certState } from "@/lib/cert";
import { check } from "@/lib/claim";
import { STEPS } from "@/lib/guide";
import { src } from "@/lib/img";
import { draftDoc, textDoc } from "@/lib/page";
import { points, saleState } from "@/lib/sale";
import { requireUser } from "@/lib/session";
import { getProduct, isProductId, saveInfo, sign } from "@/lib/store";
import { detail, isWholesaleId } from "@/lib/wholesale";
export const metadata: Metadata = { title: "상품 보기" };
export default async function Detail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; del?: string; g?: string; s?: string }> }) {
  const { id } = await params, sp = await searchParams;
  if (!isProductId(id)) notFound();
  const u = await requireUser(`/goods/${id}`), p = await getProduct(u.id, id);
  if (!p) notFound();
  const real = isWholesaleId(id), live = real ? await detail(id).catch(() => null) : null, stale = live && p.info?.v !== 2, info = stale ? await saveInfo(u.id, p, live.info).catch(() => p.info ?? null) : p.info ?? null, url = `https://domeme.domeggook.com/s/${id.slice(1)}`;
  const list = points(p, u.minMargin), state = saleState(p, u.minMargin), ok = (n: string) => list.some((x) => x.name === n && x.ok), why = (n: string) => STEPS.find((s) => s.id === n)!.why;
  const steps = [
    { id: "price", name: "가격", ok: ok("가격"), why: why("price"), panel: <PriceForm id={p.id} price={p} min={u.minMargin} floor={p.minResale} /> },
    { id: "cert", name: "인증", ok: ok("인증"), why: why("cert"), panel: <CertCard id={p.id} name={p.name} supplier={p.supplier} cert={p.cert ?? null} file={p.certFile ?? null} state={certState(p.cert, u.alertDays)} /> },
    { id: "text", name: "판매 글", ok: ok("문구"), why: why("text"), panel: <ClaimCard id={p.id} doc={JSON.stringify(p.claim ? p.claim.doc ? JSON.parse(p.claim.doc) : textDoc(p.claim.text) : draftDoc(p.id, p.name, info, !!p.photoOk))} saved={!!p.claim} shots={p.photoOk ? info?.photos.length ?? 0 : 0} blocked={real && !p.photoOk} hits={p.claim ? check(p.claim.text, p.claim.proofs) : []} noCert={p.cert?.mode !== "ok"} /> },
    { id: "done", name: "승인", ok: state.step === "on", why: why("approve"), panel: <><SaleCard id={p.id} seen={sign(p)} state={state} points={list} approval={p.approval ?? null} log={p.log ?? []} />{state.step === "on" && p.claim && <ListCard id={p.id} name={p.name} doc={p.claim.doc ?? JSON.stringify(textDoc(p.claim.text))} text={p.claim.text} price={p.price} photo={src(p.img)} photoOk={!!p.photoOk} listed={p.listedAt ?? null} />}</> },
  ];
  const want = sp.s ?? (sp.g === "approve" || sp.g === "upload" ? "done" : sp.g), first = steps.find((s) => s.id === want)?.id ?? steps.find((s) => !s.ok)?.id ?? "done";
  return (
    <div className={sp.g ? "stack guided" : "stack"}>{sp.g && <GuideBar step={sp.g} p={p} u={u} />}<Link href="/goods" className="btn sm" style={{ justifySelf: "start" }}>상품 목록</Link>
      {sp.new && <p className="note" role="status">담았습니다. 제품 정보와 설명도 함께 가져왔습니다. 아래 네 가지를 차례로 진행하십시오.</p>}
      {!real && <p className="note warn">1단계에서 담은 연습용 상품입니다. 실제 상품은 찾기에서 담아 주십시오.</p>}
      {live && !live.selling && <p className="note bad" role="alert">도매매에서 지금 판매하지 않는 상품입니다. 주문을 받기 전에 확인해 주십시오.</p>}
      {live?.selling && live.supply !== p.supply && <p className="note warn">도매매 공급가가 지금 {won(live.supply)}입니다. 저장한 공급가 {won(p.supply)}과 다릅니다. 1번 가격의 '비용 자세히 고치기'에서 공급가를 고치고 저장해 주십시오.</p>}
      <div className="title"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><div><h1>{p.name}</h1><p className="mute">{p.supplier}</p></div></div>
      {(live?.info.memo ?? info?.memo) && <p className="note warn"><b>공급사 안내</b><br />{live?.info.memo ?? info?.memo}</p>}
      {real && <InfoCard id={p.id} info={info} photoOk={!!p.photoOk} url={url} />}
      <div className="side stack"><Steps key={`${sp.s ?? ""}${sp.g ?? ""}`} steps={steps} first={first} next={!sp.g} />
        <div className="stack">
          <section className="card tight" id="supply"><h2>공급 조건</h2><dl className="facts"><dt>공급사</dt><dd>{p.supplier}</dd>{p.shipType && <><dt>배송비 방식</dt><dd>{p.shipType}</dd></>}<dt>묶음배송</dt><dd>{p.merge === "c" ? "조건이 맞으면 가능" : p.merge === "y" || p.merge === true ? "가능" : "안 됨"}</dd>{real && <><dt>상세 사진 쓰기</dt><dd>{p.photoOk ? "허용" : "허용 안 함"}</dd><dt>최저 판매가</dt><dd>{p.minResale ? won(p.minResale) : "정해진 값 없음"}</dd>{(p.unit ?? 1) > 1 && <><dt>주문 단위</dt><dd>{p.unit}개씩</dd></>}</>}</dl>
            {real && !p.photoOk && <p className="note warn">이 공급사는 상세 사진을 다른 곳에 쓰는 것을 허용하지 않습니다. 판매처에 올릴 사진은 직접 찍어 주십시오.</p>}
            {real && <a className="btn sm" style={{ justifySelf: "start" }} href={url} target="_blank" rel="noreferrer">도매매에서 보기</a>}</section>
          <section className="card tight" id="remove"><h2>선반에서 빼기</h2>{sp.del ? <><p>이 상품과 저장한 가격, 판매 글, 승인 기록, 올린 사진, 인증서 파일을 지우시겠습니까? 되돌릴 수 없습니다.</p><form action={removeProduct} className="row"><input type="hidden" name="id" value={p.id} /><Submit className="btn danger" busy="빼는 중">지우기</Submit><Link href={`/goods/${p.id}`} scroll={false} className="btn">그만두기</Link></form></> : <><p className="mute">저장한 가격, 글, 인증서도 함께 지워집니다.</p><Link href={`/goods/${p.id}?del=1#remove`} className="btn sm" style={{ justifySelf: "start" }}>이 상품 빼기</Link></>}</section>
        </div></div>
    </div>);
}
