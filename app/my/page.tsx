import type { Metadata } from "next";
import Link from "next/link";
import { logout } from "@/app/actions";
import ShopForm from "@/components/ShopForm";
import Submit from "@/components/Submit";
import { PROVIDERS } from "@/lib/oauth";
import { requireUser } from "@/lib/session";
import { listProducts } from "@/lib/store";
export const metadata: Metadata = { title: "내 정보" };
export default async function My() {
  const u = await requireUser("/my"), list = await listProducts(u.id), sup = [...new Set(list.map((p) => p.supplier))];
  return (
    <div className="stack"><h1>내 정보</h1><div className="side stack"><ShopForm shop={u.shop} alertDays={u.alertDays} minMargin={u.minMargin} />
      <div className="stack">
        <section className="card tight"><h2>공급사</h2>{sup.length ? <dl className="facts">{sup.map((s) => <div key={s} style={{ display: "contents" }}><dt>{s}</dt><dd>상품 {list.filter((p) => p.supplier === s).length}개</dd></div>)}</dl> : <p className="mute">상품을 담으면 공급사가 자동으로 추가됩니다.</p>}</section>
        <section className="card stack"><div><h2>계정</h2><p>{u.name}, {PROVIDERS[u.provider]?.label} 로그인</p></div><form action={logout}><Submit className="btn wide" busy="나가는 중">로그아웃</Submit></form><div className="row between"><Link href="/privacy" className="link">개인정보 안내</Link><Link href="/my/leave" className="link" style={{ color: "var(--bad)" }}>탈퇴하기</Link></div></section>
      </div></div></div>);
}
