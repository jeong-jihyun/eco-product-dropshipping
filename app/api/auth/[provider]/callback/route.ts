import { cookies } from "next/headers";
import { callbackUrl, enabledProviders, fetchProfile, originOf, safeNext } from "@/lib/oauth";
import { startSession } from "@/lib/session";
import { signIn } from "@/lib/store";

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params, q = new URL(req.url).searchParams, jar = await cookies();
  let saved: unknown[] = [];
  try { const v = JSON.parse(jar.get("gs_state")?.value ?? "[]"); if (Array.isArray(v)) saved = v; } catch { /* 잘못된 쿠키는 실패로 본다 */ }
  jar.delete({ name: "gs_state", path: "/api/auth" });
  const next = safeNext(saved[2]);
  const back = (e: string) => Response.redirect(`${originOf(req)}/login?e=${e}&next=${encodeURIComponent(next)}`);
  const code = q.get("code"), state = q.get("state");
  if (q.get("error")) return back("cancel");
  if (!enabledProviders().includes(provider) || !code || !state || saved[0] !== provider || saved[1] !== state) return back("fail");
  try {
    const p = await fetchProfile(provider, code, state, callbackUrl(req, provider));
    await startSession(await signIn(provider, p.id, p.name));
    return Response.redirect(`${originOf(req)}${next}`);
  } catch (e) {
    console.error("login", provider, e instanceof Error ? e.message : "unknown");
    return back("fail");
  }
}
