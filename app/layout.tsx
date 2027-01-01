import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import Link from "next/link";
import type { ReactNode } from "react";
import Nav from "@/components/Nav";
import { currentUser, loginReady } from "@/lib/session";
export const metadata: Metadata = { title: { default: "초록선반", template: "%s | 초록선반" }, description: "친환경 생활용품 셀러를 위한 상품·이익 관리 도구", icons: { icon: "/icon.svg" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: ReactNode }) {
  const u = loginReady() ? await currentUser().catch(() => null) : null;
  return (
    <html lang="ko"><body><div className="frame">
      <header className="top"><Link href="/" className="brand" aria-label="GREENSHELF 초록선반 홈"><img src="/icon.svg" width={30} height={30} alt="" /><span lang="en">GREEN<b>SHELF</b></span></Link><div className="tools"><Link href="/guide" className="link">사용법</Link>{u ? <Link href="/my" className="btn sm">내 정보</Link> : <Link href="/login" className="btn sm soft">로그인</Link>}</div></header>
      <Nav /><main>{children}</main>
    </div></body></html>
  );
}
