import { openFile } from "@/lib/files";
import { currentUser } from "@/lib/session";
import { getProduct } from "@/lib/store";
/** 판매 글에 직접 올린 사진. 본인만 연다. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; pic: string }> }) {
  const { id, pic } = await params, u = await currentUser(), f = u && (await getProduct(u.id, id))?.pics?.find((x) => x.id === pic), body = f ? await openFile(f.path) : null;
  if (!f || !body) return new Response("사진을 찾지 못했습니다.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });
  return new Response(body, { headers: { "Content-Type": f.type, "Cache-Control": "private, max-age=86400, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" } });
}
