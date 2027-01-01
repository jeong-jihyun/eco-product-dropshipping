import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "손익" };
export default function Page() { return <div className="empty"><img src="/img/t-kitchen.webp" alt="" /><h1>손익 집계는 준비 중입니다</h1><p>주문을 바탕으로 상품별 예상 이익을 모아 보는 화면입니다. 상품 하나의 예상 이익은 지금도 상품 화면에서 볼 수 있습니다.</p><Link href="/goods" className="btn main">내 상품 보기</Link></div>; }
