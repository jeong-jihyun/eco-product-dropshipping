import Link from "next/link";
import { addProduct } from "@/app/actions";
import { won } from "@/lib/calc";
import type { Item } from "@/lib/catalog";
import Icon from "./Icon";
import Submit from "./Submit";
/** 도매 상품 카드. 홈 진열과 찾기에서 같이 쓴다. */
export default function ItemCard({ m, have }: { m: Item; have: boolean }) {
  return <article className="pc"><img src={`/img/${m.img}.webp`} alt="" /><h3>{m.name}</h3>
    <p className="sub">{m.supplier}<br />배송비 {won(m.ship)}<br />{m.merge ? `${m.area} 묶음 가능` : "묶음배송 안 됨"}</p>
    <div className="end num"><b>{won(m.supply)}</b>{have ? <Link href={`/goods/${m.id}`} className="plus has" aria-label={`${m.name} 담음, 보기`}><Icon name="check" /></Link>
      : <form action={addProduct}><input type="hidden" name="id" value={m.id} /><Submit className="plus" label={`${m.name} 담기`}><Icon name="plus" /></Submit></form>}</div></article>;
}
