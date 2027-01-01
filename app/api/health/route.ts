import { db, dbReady } from "@/lib/db";
import { checkLabel } from "@/lib/ecolabel";
import { checkFiles } from "@/lib/files";
import { keyShape } from "@/lib/key";
import { enabledProviders } from "@/lib/oauth";
import { checkInfo } from "@/lib/wholesale";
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
  const [ecolabel, files, info] = await Promise.all([checkLabel(), checkFiles(), checkInfo()]);
  return Response.json({ store, ecolabel, files, info, login: enabledProviders() }, { status: store === "ok" ? 200 : 503, headers: { "cache-control": "no-store" } });
}
