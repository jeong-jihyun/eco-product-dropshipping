import { fetchShot } from "@/lib/fetch-shot";
import { currentUser } from "@/lib/session";
import { getProduct } from "@/lib/store";
/** 공급사 설명 사진. 로그인한 사람이 담은 상품에 적힌 주소만 대신 받아 준다. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params, none = () => new Response("사진을 찾지 못했습니다.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });
  const u = await currentUser(), url = u && /^\d{1,2}$/.test(n) ? (await getProduct(u.id, id))?.info?.photos[Number(n)] : null;
  const r = url ? await fetchShot(url).catch((e) => { console.error("shot", new URL(url).hostname, e instanceof Error ? e.message.slice(0, 120) : ""); return null; }) : null;
  return r ? new Response(r.body, { headers: { "Content-Type": r.type, "Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" } }) : none();
}
