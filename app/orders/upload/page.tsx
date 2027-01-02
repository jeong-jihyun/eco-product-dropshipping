import type { Metadata } from "next";
import OrderSteps from "@/components/OrderSteps";
import UploadOrders from "@/components/UploadOrders";
import { waitingCount } from "@/lib/orders";
import { requireUser } from "@/lib/session";
export const metadata: Metadata = { title: "주문 파일 올리기" };
export default async function Page() {
  const u = await requireUser("/orders/upload"), n = await waitingCount(u.id);
  return <div className="stack flow"><h1>주문 파일 올리기</h1><OrderSteps now="upload" open={n > 0} /><p className="tip">판매처에서 내려받은 주문 엑셀을 그대로 올립니다. 어느 판매처의 파일인지는 앱이 알아냅니다.</p><UploadOrders /></div>;
}
