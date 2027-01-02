import Link from "next/link";
import OrderSteps from "./OrderSteps";
/** 앞 순서를 마치지 않고 들어온 사람을 말없이 다른 화면으로 보내지 않고, 무엇을 먼저 해야 하는지 알린다. */
export default function NotYet({ title, now, link }: { title: string; now: string; link: boolean }) {
  return <div className="stack flow"><h1>{title}</h1><OrderSteps now={now} open={link} /><section className="ord need"><h2>{link ? "상품 연결을 먼저 마쳐 주십시오" : "처리할 주문이 없습니다"}</h2>
    <p>{link ? "어떤 상품을 보낼지 정하지 않은 주문이 있습니다. 2번 '확인'에서 상품을 고르면 이 화면을 쓸 수 있습니다." : "이 화면은 주문이 들어 있어야 쓸 수 있습니다. 실제 주문이 없으면 예시 주문으로 연습할 수 있습니다."}</p>
    {link ? <Link href="/orders/check" className="btn main wide">상품 연결하러 가기</Link> : <><Link href="/orders/practice" className="btn main wide">예시 주문으로 연습하기</Link><Link href="/orders/upload" className="btn wide">실제 주문 파일 올리기</Link></>}</section></div>;
}
