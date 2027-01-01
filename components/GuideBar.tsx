import Link from "next/link";
import { look, STEPS } from "@/lib/guide";
import type { Product } from "@/lib/store";
/** 사용법에서 넘어온 사람에게 지금 몇 번째 순서인지, 끝났으면 다음이 무엇인지 알린다. */
export default function GuideBar({ step, p, u }: { step: string; p: Product; u: { minMargin: number } }) {
  const i = STEPS.findIndex((s) => s.id === step);
  if (i < 0) return null;
  const ok = look(u, p).done[step], next = STEPS[i + 1];
  return <div className={`gbar ${ok ? "ok" : ""}`} role="status"><span className="no">{i + 1}</span><div><b>{STEPS[i].name}</b><span className="mute">{ok ? "완료되었습니다" : step in look(u, p).done ? "주황색 테두리 칸에서 진행합니다" : "마친 뒤 다음으로 이동합니다"}</span></div>
    {ok && next ? <Link href={`/guide/${next.id}?p=${p.id}`} className="btn sm main">다음 순서</Link> : <Link href={`/guide/${step}?p=${p.id}`} className="btn sm">설명 보기</Link>}</div>;
}
