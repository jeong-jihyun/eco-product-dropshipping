import Ask from "./Ask";
import { stopPractice } from "@/app/orders/actions";
const SAY = { check: [1, "상품 연결하기", "판매처의 상품 이름과 내 상품 이름이 달라서, 무엇을 보낼지 앱에 알려 줍니다."], ready: [1, "상품 연결 끝", "무엇을 보낼지 정해졌습니다. 이제 상자로 묶습니다."], pack: [2, "상자 확인하기", "같은 손님에게 가는 상품은 한 상자로 보내야 배송비가 줄어듭니다."], sheet: [3, "발주서 받고 표시하기", "공급사에 보낼 표를 엑셀로 받고, 보냈다고 표시합니다."] } as const;
/** 연습 중에 지금 하는 일과 까닭을 알린다. 누를 곳은 화면에 '여기' 표시(.here)로 알린다. */
export default function OrderCoach({ step }: { step: keyof typeof SAY }) {
  const [n, name, why] = SAY[step];
  return <div className="coach" role="status"><span className="no">{n}</span><div><b>연습 {n}/3: {name}</b><p>{why}</p><p><b>주황색 &apos;여기&apos; 표시를 누르십시오.</b> 보이지 않으면 화면을 아래로 내리십시오.</p></div></div>;
}
export function QuitPractice() { return <Ask action={stopPractice} label="연습 그만두기" ask="연습을 끝내고 예시 주문을 모두 지웁니다." yes="그만두고 지우기"><></></Ask>; }
