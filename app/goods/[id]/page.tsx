import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removeProduct } from "@/app/actions";
import PriceForm from "@/components/PriceForm";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/session";
import { getProduct, isProductId } from "@/lib/store";
export const metadata: Metadata = { title: "상품 보기" };
export default async function Detail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; del?: string }> }) {
  const { id } = await params, sp = await searchParams;
  if (!isProductId(id)) notFound();
  const u = await requireUser(`/goods/${id}`), p = await getProduct(u.id, id);
  if (!p) notFound();
  return (
    <div className="stack"><Link href="/goods" className="btn sm" style={{ justifySelf: "start" }}>상품 목록</Link>
      {sp.new && <p className="note" role="status">담았어요. 공급가와 배송비를 채워 두었으니 판매가를 확인해 보세요.</p>}
      <div className="title"><img src={`/img/${p.img}.webp`} alt="" /><div><h1>{p.name}</h1><p className="mute">{p.supplier}, {p.area}</p></div></div>
      <div className="side stack"><PriceForm id={p.id} price={p} min={u.minMargin} />
        <div className="stack">
          <section className="card tight"><h2>공급 조건</h2><dl className="facts"><dt>공급사</dt><dd>{p.supplier}</dd><dt>출고지</dt><dd>{p.area}</dd><dt>묶음배송</dt><dd>{p.merge ? "같은 출고지끼리 가능" : "안 됨"}</dd></dl></section>
          <section className="card tight"><h2>다음 단계에 열려요</h2><p>환경표지 인증 확인은 3단계, 상세페이지 문구 점검과 판매 승인은 4단계에 들어갑니다.</p></section>
          <section className="card tight" id="remove"><h2>선반에서 빼기</h2>{sp.del ? <><p>{p.name}과 저장한 가격을 지울까요? 되돌릴 수 없어요.</p><form action={removeProduct} className="row"><input type="hidden" name="id" value={p.id} /><Submit className="btn danger" busy="빼는 중">지우기</Submit><Link href={`/goods/${p.id}`} scroll={false} className="btn">그만두기</Link></form></> : <><p className="mute">저장한 가격도 함께 지워져요.</p><Link href={`/goods/${p.id}?del=1#remove`} className="btn sm" style={{ justifySelf: "start" }}>이 상품 빼기</Link></>}</section>
        </div></div>
    </div>);
}
