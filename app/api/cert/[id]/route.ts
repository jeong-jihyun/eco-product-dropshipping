import { openFile } from "@/lib/files";
import { currentUser } from "@/lib/session";
import { getProduct } from "@/lib/store";
/** 인증서 열기. 로그인한 사람의 상품에 붙은 파일만 내준다. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser(), none = () => new Response("파일을 찾지 못했습니다.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "private, no-store" } });
  if (!u) return none();
  const f = (await getProduct(u.id, (await params).id))?.certFile;
  if (!f) return none();
  const body = await openFile(f.path);
  if (!body) return none();
  return new Response(body, { headers: { "Content-Type": f.type, "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(f.name)}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", ...(f.type === "application/pdf" ? {} : { "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'" }) } });
}
