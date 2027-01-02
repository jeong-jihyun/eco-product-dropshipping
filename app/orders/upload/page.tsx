import type { Metadata } from "next";
import Link from "next/link";
import OrderSteps from "@/components/OrderSteps";
import UploadOrders from "@/components/UploadOrders";
import { waitingCount } from "@/lib/orders";
import { requireUser } from "@/lib/session";
export const metadata: Metadata = { title: "주문 파일 올리기" };
export default async function Page() {
  const u = await requireUser("/orders/upload"), n = await waitingCount(u.id);
  return <div className="stack flow"><h1>주문 파일 올리기</h1><OrderSteps now="upload" open={n > 0} />{n === 0 && <section className="ord need"><h2>처음이십니까?</h2><p>파일이 없어도 예시 주문으로 처음부터 끝까지 해 볼 수 있습니다.</p><Link href="/orders/practice" className="btn main wide">파일 없이 연습하기</Link></section>}<p className="tip">판매처에서 내려받은 주문 엑셀을 그대로 올립니다. 어느 판매처의 파일인지는 앱이 알아냅니다.</p><UploadOrders /><section className="ord"><h2>예시 파일로 올려 보기</h2><p>파일을 올리는 것까지 해 보려면 예시 파일을 내려받아 위의 &apos;주문 엑셀&apos; 칸에 올리십시오. <b>비밀번호는 1234입니다.</b></p><a href="/sample/order.xlsx" download="예시_주문_파일.xlsx" className="btn wide">예시 주문 파일 내려받기</a></section></div>;
}
