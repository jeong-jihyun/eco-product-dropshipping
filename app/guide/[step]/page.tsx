import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CopyButton from "@/components/CopyButton";
import PageImages from "@/components/PageImages";
import { textDoc } from "@/lib/page";
import GuideDoing from "@/components/GuideDoing";
import { won } from "@/lib/calc";
import { place, STEPS } from "@/lib/guide";
import { guideData } from "@/lib/guide-data";
type P = { params: Promise<{ step: string }>; searchParams: Promise<{ p?: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { step } = await params; return { title: STEPS.find((s) => s.id === step)?.name ?? "사용법" }; }
export default async function GuideStep({ params, searchParams }: P) {
  const { step } = await params, i = STEPS.findIndex((s) => s.id === step);
  if (i < 0) notFound();
  const { u, list, p, done, now } = await guideData((await searchParams).p), s = STEPS[i], ok = done[step], q = p ? `?p=${p.id}` : "", prev = STEPS[i - 1], next = STEPS[i + 1], go = ok && step === "login" ? null : place(step, p?.id), need = i > 1 && step !== "keep" && !p;
  const first = STEPS.find((x) => x.id === now)!;
  return (
    <div className="guide"><div className="row between"><Link href={`/guide${q}`} className="btn sm">목차</Link><span className="mute num">{i + 1} / {STEPS.length}</span></div>
      {p && i > 1 && step !== "keep" && <GuideDoing p={p} list={list} path={`/guide/${step}`} />}
      <section className="card how"><div className="stack"><div className="row between"><h1><span className="no">{i + 1}</span>{s.name}</h1>{ok && <span className="st">완료</span>}</div><p>{s.why}</p>
        <ol className="do">{s.do.map((t) => <li key={t}>{t}</li>)}</ol>
        {step === "upload" && p && (p.approval && done.approve && p.claim ? <><PageImages name={p.name} doc={p.claim.doc ?? JSON.stringify(textDoc(p.claim.text))} /><CopyButton text={p.claim.text} label="글만 복사" done="글을 복사했습니다. 판매처에 붙여 넣으십시오." /><CopyButton text={String(p.price)} label={`판매가 ${won(p.price)} 복사`} done="판매가를 복사했습니다." /></> : <div className="note warn tight"><p>먼저 마쳐야 할 순서가 있습니다: {first.name}</p><Link href={`/guide/${now}${q}`} className="btn sm" style={{ justifySelf: "start" }}>해당 순서로 이동</Link></div>)}
        {need ? <div className="note warn tight"><p>{u ? "판매할 상품을 먼저 담아야 합니다." : "먼저 로그인한 뒤 상품을 담아야 합니다."}</p><Link href={`/guide/${now}`} className="btn sm" style={{ justifySelf: "start" }}>{first.name}부터 진행</Link></div>
          : go && !(step === "upload" && !done.approve) && <a href={go[0]} className={`btn wide ${ok ? "" : "main"}`}>{ok ? (step === "pick" ? "다른 상품 담기" : "다시 보기") : go[1]}</a>}
        <p className="note"><b>완료 기준</b><br />{s.end}</p>{s.tip && <p className="mute">{s.tip}</p>}{s.more && <><p><b>{s.more[3]}</b></p><img src={`/guide/${s.more[0]}.webp`} width={s.more[1]} height={s.more[2]} alt={s.more[3]} /></>}</div>
        {s.pic && <img src={`/guide/${s.pic[0]}.webp`} width={s.pic[1]} height={s.pic[2]} alt={`${s.name} 화면. 누를 곳에 번호가 표시되어 있습니다.`} />}</section>
      <nav className="turn" aria-label="순서 옮기기">{prev ? <Link href={`/guide/${prev.id}${q}`} className="btn">이전</Link> : <span />}{next ? <Link href={`/guide/${next.id}${q}`} className={`btn ${ok || !(step in done) ? "main" : ""}`}>다음: {next.name}</Link> : <Link href={`/guide${q}`} className="btn main">목차로 이동</Link>}</nav>
    </div>);
}
