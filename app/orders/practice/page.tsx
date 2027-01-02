import type { Metadata } from "next";
import Link from "next/link";
import { startPractice } from "../actions";
import Submit from "@/components/Submit";
import { currentUser } from "@/lib/session";
import { listProducts } from "@/lib/store";
export const metadata: Metadata = { title: "주문 처리 연습" };
const DO = [["상품 연결하기", "손님이 주문한 상품이 내 상품 중 무엇인지 고릅니다."], ["상자 확인하기", "같은 손님에게 함께 보낼 상품이 묶였는지 봅니다."], ["발주서 받고 표시하기", "공급사에 보낼 표를 엑셀로 받고 '발주했습니다'를 누릅니다."]];
export default async function Page({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const u = await currentUser(), none = u ? !(await listProducts(u.id)).length : false;
  return <div className="stack flow"><h1>주문 처리 연습</h1>{(await searchParams).e && <p className="note bad" role="alert">연습을 준비하지 못했습니다. 다시 눌러 주십시오.</p>}
    <section className="card stack"><h2>이런 상황입니다</h2><p>손님 2명이 내 스마트스토어에서 상품을 주문했습니다. 물건은 내가 아니라 <b>공급사</b>가 가지고 있습니다.</p><p>그래서 공급사에 &quot;누구에게 무엇을 보내 달라&quot;고 적은 표를 보내야 합니다. 이 표가 <b>발주서</b>입니다.</p>
      <ol className="chain"><li><b>손님</b><span>내 가게에서 주문</span></li><li className="me"><b>나</b><span>발주서를 만들어 전달</span></li><li><b>공급사</b><span>손님에게 바로 발송</span></li></ol></section>
    <section className="card stack"><h2>연습에서 할 일 3가지</h2><ol className="do">{DO.map(([a, b]) => <li key={a}><div><b>{a}</b><br />{b}</div></li>)}</ol>
      {none ? <><p className="note warn">연습하려면 내 상품이 하나 이상 있어야 합니다. 아무 상품이나 담고 돌아오십시오.</p><Link href="/find" className="btn main wide">상품 담으러 가기</Link></> : u ? <form action={startPractice}><Submit className="btn main wide" busy="예시 주문을 넣는 중">연습 시작</Submit></form> : <Link href="/login?next=/orders/practice" className="btn main wide">로그인하고 연습 시작</Link>}
      <p className="mute">예시 주문의 이름과 주소는 지어낸 것입니다. 실제로 주문되거나 결제되는 일은 없으며, 마치면 한 번에 지울 수 있습니다.</p></section></div>;
}
