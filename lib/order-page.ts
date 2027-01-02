import { redirect } from "next/navigation";
import { pack } from "./order";
import { goodsMap, waiting } from "./orders";
import { requireUser } from "./session";
import { listProducts } from "./store";
/** 묶기와 발주서 화면이 같이 쓰는 자료. 연결하지 않은 주문이 있으면 확인 화면으로 보낸다. */
export async function packed(path: string) {
  const u = await requireUser(path), [all, goods] = await Promise.all([waiting(u.id), listProducts(u.id)]), map = goodsMap(goods);
  if (!all.length) redirect("/orders");
  if (all.some((o) => !o.pid || !map.has(o.pid))) redirect("/orders/check");
  return { u, boxes: pack(all, map), img: new Map(goods.map((g) => [g.id, g.img])) };
}
