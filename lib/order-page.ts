import { pack } from "./order";
import { goodsMap, isDemo, waiting } from "./orders";
import { requireUser } from "./session";
import { listProducts } from "./store";
/** 묶기와 발주서 화면이 같이 쓰는 자료. 아직 쓸 수 없으면 무엇이 모자란지(need)를 알려 준다. */
export async function packed(path: string) {
  const u = await requireUser(path), [all, goods] = await Promise.all([waiting(u.id), listProducts(u.id)]), map = goodsMap(goods);
  const need = !all.length ? "order" as const : all.some((o) => !o.pid || !map.has(o.pid)) ? "link" as const : null;
  return { u, need, demo: all.some(isDemo), boxes: need ? [] : pack(all, map), img: new Map(goods.map((g) => [g.id, g.img])) };
}
