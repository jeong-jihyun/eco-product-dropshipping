import { openFile } from "@/lib/files";
import { currentUser } from "@/lib/session";
/** 이용자가 등록한 도매꾹 양식. 본인만 받는다. */
export async function GET() {
  const u = await currentUser(), body = u?.form ? await openFile(u.form.path) : null, head = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  return body ? new Response(body as BodyInit, { headers: { ...head, "Content-Type": "application/octet-stream", "Content-Disposition": "attachment" } }) : new Response("양식이 없습니다.", { status: 404, headers: { ...head, "Content-Type": "text/plain; charset=utf-8" } });
}
