import { look } from "./guide";
import { saleState } from "./sale";
import { currentUser } from "./session";
import { listProducts } from "./store";
/** 로그인한 사람의 상품과 진행 정도. 고른 상품이 없으면 아직 승인하지 않은 가장 최근 상품을 보여 준다. */
export async function guideData(pick: unknown) {
  const u = await currentUser().catch(() => null), list = u ? await listProducts(u.id).catch((e) => { console.error("guide", e); return []; }) : [];
  const p = list.find((x) => x.id === pick) ?? list.find((x) => saleState(x, u!.minMargin).step !== "on") ?? list[0] ?? null;
  return { u, list, p, ...look(u, p) };
}
