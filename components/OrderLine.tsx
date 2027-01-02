import { src } from "@/lib/img";
export default function OrderLine({ img, name, sub, qty }: { img?: string; name: string; sub?: string; qty: number }) { return <div className="ln">{img ? <img src={src(img)} alt="" referrerPolicy="no-referrer" /> : <span />}<div><b>{name}</b>{sub && <p className="mute">{sub}</p>}</div><b className="num">{qty}개</b></div>; }
