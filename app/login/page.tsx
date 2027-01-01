import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { enabledProviders, PROVIDERS, safeNext } from "@/lib/oauth";
import { currentUser, loginReady } from "@/lib/session";
export const metadata: Metadata = { title: "로그인" };
const MSG: Record<string, string> = { cancel: "로그인을 그만두셨습니다. 다시 하려면 아래에서 골라 주십시오.", fail: "로그인하지 못했습니다. 잠시 뒤에 다시 눌러 주십시오." };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; e?: string }> }) {
  const q = await searchParams, next = safeNext(q.next);
  if (await currentUser()) redirect(next);
  return (
    <div className="stack narrow" style={{ margin: "0 auto" }}><div className="empty" style={{ paddingBottom: 8 }}><img src="/img/banner.webp" alt="" /><h1>로그인</h1><p>담은 상품과 가격이 내 계정에 저장됩니다.</p></div>
      {q.e && MSG[q.e] && <p className="note bad" role="alert">{MSG[q.e]}</p>}
      {loginReady() ? <>{enabledProviders().map((n) => <a key={n} className={`btn wide ${n}`} href={`/api/auth/${n}?next=${encodeURIComponent(next)}`}>{PROVIDERS[n].label}로 계속하기</a>)}
        <p className="mute">처음이면 자동으로 가입됩니다. 별명과 직접 넣은 가게 정보만 저장하고 비밀번호는 받지 않습니다. <Link href="/privacy" style={{ textDecoration: "underline" }}>개인정보 안내</Link></p></>
        : <p className="note warn">로그인을 준비하고 있습니다. 지금은 상품을 둘러볼 수 있습니다.</p>}
      <Link href="/find" className="btn wide">로그인하지 않고 둘러보기</Link>
    </div>);
}
