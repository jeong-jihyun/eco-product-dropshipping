import type { Metadata } from "next";
import Link from "next/link";
import GuideDoing from "@/components/GuideDoing";
import { ASK, STEPS, WORDS } from "@/lib/guide";
import { guideData } from "@/lib/guide-data";
export const metadata: Metadata = { title: "사용법" };
export default async function Guide({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { list, p, done, now } = await guideData((await searchParams).p), q = p ? `?p=${p.id}` : "", n = STEPS.findIndex((s) => s.id === now);
  return (
    <div className="guide"><div className="stack"><h1>사용법</h1><p>초록선반은 상품을 미리 구매하지 않고 판매하는 분의 업무를 정리하는 도구입니다. 손님이 구매하면 공급사가 손님에게 직접 발송합니다. 아래 순서를 누르면 설명이 열리며, 해당 화면으로 이동하여 바로 진행할 수 있습니다.</p></div>
      {p && <GuideDoing p={p} list={list} path="/guide" />}
      <Link href={`/guide/${now}${q}`} className="btn main wide">{n ? `이어서 진행: ${n + 1}. ${STEPS[n].name}` : "1번부터 시작"}</Link>
      <nav className="toc" aria-label="사용법 차례"><ol>{STEPS.map((s, i) => <li key={s.id} id={s.id} className={done[s.id] ? "ok" : s.id === now ? "now" : "later"}><Link href={`/guide/${s.id}${q}`}><span className="no">{i + 1}</span>{s.name}{done[s.id] ? <span className="st">완료</span> : s.id === now && <span className="st warn">현재 순서</span>}</Link></li>)}</ol></nav>
      <section className="card stack" id="ask"><h2>자주 묻는 질문</h2><dl className="words">{ASK.map(([t, a]) => <div key={t}><dt>{t}</dt><dd>{a}</dd></div>)}</dl></section>
      <section className="card stack" id="words"><h2>용어 설명</h2><dl className="words">{WORDS.map(([t, a]) => <div key={t}><dt>{t}</dt><dd>{a}</dd></div>)}</dl></section>
    </div>);
}
