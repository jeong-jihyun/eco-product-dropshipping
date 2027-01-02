"use client";
import { useActionState, useState } from "react";
import type { Result } from "@/app/actions";
import { linkOrder } from "@/app/orders/actions";
import { src } from "@/lib/img";
import { safe } from "@/lib/safe";
import { useFormStatus } from "react-dom";
type G = { id: string; name: string; img: string; supplier: string };
const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 1);
function Picks({ list, here }: { list: G[]; here: boolean }) { const { pending } = useFormStatus(); return <div className="pickp">{list.map((g, i) => <button key={g.id} className={here && !i ? "here" : ""} name="pid" value={g.id} disabled={pending}><img src={src(g.img)} alt="" referrerPolicy="no-referrer" /><span><b>{g.name}</b><span className="mute">{g.supplier}</span></span></button>)}</div>; }
export default function LinkOrder({ id, title, option, market, count, goods, here }: { here: boolean; id: string; title: string; option: string; market: string; count: number; goods: G[] }) {
  const [r, run] = useActionState<Result, FormData>(safe(linkOrder), {}), [q, setQ] = useState(""), w = words(q || title), score = (g: G) => { const n = g.name.toLowerCase(); return w.filter((x) => n.includes(x)).length; };
  const list = goods.map((g) => ({ g, n: score(g) })).filter((x) => !q || x.n).sort((a, b) => b.n - a.n).slice(0, 5).map((x) => x.g);
  return <section className="ord need"><div className="row between"><h2>상품을 연결해 주십시오</h2><span className="st warn">주문 {count}줄</span></div>
    <p>{market}의 <b>{title}</b>{option && <> ({option})</>}에는 어떤 상품을 보냅니까? 한 번 고르면 다음부터 자동으로 연결합니다.</p>
    <form action={run} className="stack"><input type="hidden" name="id" value={id} /><label>주문 1개에 보낼 상품 개수<input name="per" inputMode="numeric" defaultValue="1" /></label>
      {goods.length > 5 && <label>내 상품에서 찾기<input value={q} placeholder="상품 이름" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} /></label>}
      {list.length ? <Picks list={list} here={here} /> : <p className="mute">같은 이름의 상품이 없습니다.</p>}</form>{r.error && <p className="note bad" role="alert">{r.error}</p>}</section>;
}
