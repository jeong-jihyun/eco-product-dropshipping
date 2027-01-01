import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/components/Icon";
import { calc, won } from "@/lib/calc";
import { certState } from "@/lib/cert";
import { src } from "@/lib/img";
import { saleState } from "@/lib/sale";
import { requireUser } from "@/lib/session";
import { listProducts } from "@/lib/store";
export const metadata: Metadata = { title: "상품" };
export default async function Goods() {
  const u = await requireUser("/goods"), list = await listProducts(u.id);
  if (!list.length) return <div className="empty"><img src="/img/t-bag.webp" alt="" /><h1>담은 상품이 없습니다</h1><p>상품을 담으면 여기에 모입니다.</p><Link href="/find" className="btn main">상품 찾기</Link></div>;
  return <div><h1>상품 {list.length}개</h1>{list.map((p) => { const c = calc(p, u.minMargin), s = certState(p.cert, u.alertDays), a = saleState(p, u.minMargin); return <Link key={p.id} href={`/goods/${p.id}`} className="item"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><span className="tight" style={{ gap: 4 }}><b>{p.name}</b><span className="mute num">{won(p.price)}, 한 개에 {won(c.gain)}</span><span className="row" style={{ gap: 4 }}><span className={`st ${a.tone}`}>{a.label}</span><span className={`st ${c.ok ? "" : "bad"}`}>이익률 {c.rate.toFixed(0)}%</span>{s.todo && <span className={`st ${s.tone}`}>{s.label}</span>}</span></span><Icon name="go" /></Link>; })}</div>;
}
