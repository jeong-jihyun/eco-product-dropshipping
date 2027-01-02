import type { Metadata } from "next";
import Link from "next/link";
import { leave } from "@/app/actions";
import Submit from "@/components/Submit";
import { requireUser } from "@/lib/session";
export const metadata: Metadata = { title: "탈퇴" };
export default async function Leave({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  await requireUser("/my/leave");
  return <form action={leave} className="card stack narrow"><h1>탈퇴하시겠습니까?</h1><p>담은 상품과 가격, 주문과 손님 정보, 판매 글, 승인 기록, 올린 사진, 인증 기록과 인증서 파일, 가게 정보, 로그인 기록을 바로 지웁니다. 되돌릴 수 없습니다.</p>{(await searchParams).e && <p className="note bad" role="alert">아래 확인란을 먼저 눌러 주십시오.</p>}<label className="check"><input type="checkbox" name="agree" />모두 지워지는 것을 확인했습니다</label><div className="row"><Submit className="btn danger" busy="지우는 중">탈퇴하고 모두 지우기</Submit><Link href="/my" className="btn">그만두기</Link></div></form>;
}
