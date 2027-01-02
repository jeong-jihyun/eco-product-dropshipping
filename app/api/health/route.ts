import { db, dbReady } from "@/lib/db";
import { checkLabel } from "@/lib/ecolabel";
import { checkFiles } from "@/lib/files";
import { keyShape } from "@/lib/key";
import { enabledProviders } from "@/lib/oauth";
import { checkOrders } from "@/lib/orders";
import { checkInfo } from "@/lib/wholesale";
import { unstable_cache } from "next/cache";
/** 쓰기가 들어가는 점검이라 한 시간에 한 번만 한다. */
const orders = unstable_cache(checkOrders, ["orders-check-1"], { revalidate: 3600 });
/** 연결 점검. 비밀 값이나 오류 내용은 내보내지 않고 어디서 막혔는지만 알려 준다. */
export const dynamic = "force-dynamic";
export async function GET() {
  let store = "ok";
  if (!dbReady) store = "no-key";
  else try { await db.get("health/check"); } catch (e) {
    const code = String((e as { code?: unknown }).code ?? "");
    store = e instanceof SyntaxError ? "key-broken" : code.startsWith("app/") ? "key-invalid" : "db-error";
    console.error("health", e instanceof SyntaxError ? `열쇠 형식 오류 ${JSON.stringify(keyShape(process.env.FIREBASE_SERVICE_ACCOUNT ?? ""))}` : `${code} ${e instanceof Error ? e.message.slice(0, 200) : ""}`);
  }
  const [ecolabel, files, info, order] = await Promise.all([checkLabel(), checkFiles(), checkInfo(), dbReady ? orders() : "no-key"]);
  return Response.json({ store, ecolabel, files, info, order, login: enabledProviders() }, { status: store === "ok" ? 200 : 503, headers: { "cache-control": "no-store" } });
}
