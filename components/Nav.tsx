"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const MENU = [
  ["/", "홈", "M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-5h4v5"], ["/find", "찾기", "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14m9 16-4-4"],
  ["/goods", "상품", "M4 12V4h8l8 8-8 8zM8.5 8.5v.01"], ["/orders", "주문", "m3 8 9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9"], ["/profit", "손익", "M4 20V10M10 20V4M16 20v-7M22 20H2"],
];
export default function Nav() {
  const path = usePathname();
  return <nav className="nav" aria-label="메뉴">{MENU.map(([href, label, d]) => <Link key={href} href={href} aria-current={(href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg><span>{label}</span></Link>)}</nav>;
}
