import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "주문" };
export default function Page() { return <div className="empty"><img src="/img/t-bag.webp" alt="" /><h1>주문 관리는 준비 중입니다</h1><p>판매처에서 받은 주문 엑셀을 올리면 공급사별 발주서를 만드는 화면입니다.</p><Link href="/goods" className="btn main">내 상품 보기</Link></div>; }
