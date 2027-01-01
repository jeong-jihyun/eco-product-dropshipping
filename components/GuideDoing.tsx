import Link from "next/link";
import { src } from "@/lib/img";
import type { Product } from "@/lib/store";
/** 사용법에서 지금 다루는 상품. 여러 개면 바꿀 수 있다. */
export default function GuideDoing({ p, list, path }: { p: Product; list: Product[]; path: string }) {
  const other = list.filter((x) => x.id !== p.id);
  return <div className="doing"><img src={src(p.img)} alt="" referrerPolicy="no-referrer" /><div><span className="mute">진행 중인 상품</span><br /><b>{p.name}</b></div>
    {other.length > 0 && <details><summary>다른 상품 선택</summary>{other.slice(0, 20).map((x) => <Link key={x.id} href={`${path}?p=${x.id}`}>{x.name}</Link>)}</details>}</div>;
}
