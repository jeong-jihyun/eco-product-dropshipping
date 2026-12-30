import Link from "next/link";
import { addProduct } from "@/app/actions";
import { won } from "@/lib/calc";
import type { Item } from "@/lib/wholesale-read";
import Icon from "./Icon";
import Submit from "./Submit";
/** 도매 상품 카드. 홈 진열과 찾기에서 같이 쓴다. */
export default function ItemCard({ m, have }: { m: Item; have: boolean }) {
  return <article className="pc"><img src={m.img} alt="" loading="lazy" referrerPolicy="no-referrer" /><h3 title={m.name}>{m.name}</h3>
    <p className="sub">{m.seller}<br />{m.ship === 0 ? "무료배송" : m.ship === null ? "배송비 확인 필요" : `배송비 ${won(m.ship)}`}{m.unit > 1 && <><br />{m.unit}개씩 주문</>}{m.bizOnly && <><br />사업자만 구매</>}</p>
    <div className="end num"><b>{won(m.price)}</b>{have ? <Link href={`/goods/${m.id}`} className="plus has" aria-label={`${m.name} 담음, 보기`}><Icon name="check" /></Link>
      : <form action={addProduct}><input type="hidden" name="id" value={m.id} /><Submit className="plus" label={`${m.name} 담기`}><Icon name="plus" /></Submit></form>}</div></article>;
}
