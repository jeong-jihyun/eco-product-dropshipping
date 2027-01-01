/** 상품 한 개를 팔 때의 예상 이익. 세금은 넣지 않는다. */
export const FIELDS = [
  { key: "price", label: "판매가", unit: "원", max: 10_000_000 }, { key: "supply", label: "공급가", unit: "원", max: 10_000_000 },
  { key: "ship", label: "배송비", unit: "원", max: 1_000_000 }, { key: "pack", label: "포장비", unit: "원", max: 1_000_000 },
  { key: "fee", label: "수수료", unit: "%", max: 50 }, { key: "ad", label: "개당 광고비", unit: "원", max: 1_000_000 },
  { key: "ret", label: "반품 예상", unit: "%", max: 50 },
] as const;
export type Key = (typeof FIELDS)[number]["key"];
export type Price = Record<Key, number>;
export const firstPrice = (supply: number, ship: number, floor = 0): Price => ({ price: Math.max(floor, 100, Math.ceil((supply + ship + 300) * 1.5 / 100) * 100), supply, ship, pack: 0, fee: 6, ad: 300, ret: 2 });
export function calc(p: Price, min: number) {
  const parts = [
    { name: "공급가", value: p.supply }, { name: "배송비", value: p.ship }, { name: "포장비", value: p.pack },
    { name: "수수료", value: Math.round(p.price * p.fee / 100) }, { name: "광고비", value: p.ad }, { name: "반품 예상", value: Math.round(p.price * p.ret / 100) },
  ];
  const gain = p.price - parts.reduce((a, b) => a + b.value, 0), rate = p.price > 0 ? gain / p.price * 100 : 0;
  const room = 1 - (p.fee + p.ret + min) / 100;
  /** 기준 이익률을 맞추는 가장 낮은 판매가. 비율만으로 이미 넘치면 없다. */
  const need = room > 0 ? Math.ceil((p.supply + p.ship + p.pack + p.ad) / room / 100) * 100 : null;
  return { parts, gain, rate, ok: p.price > 0 && rate >= min, need };
}
/** 숫자 칸 읽기. 쉼표는 지우고, 빈칸·글자·범위 밖은 이유를 돌려준다. */
export function readNumber(v: unknown, label: string, max: number, whole: boolean, min = 0): { n: number } | { error: string } {
  const s = String(v ?? "").replace(/[,\s]/g, ""), josa = (label.charCodeAt(label.length - 1) - 44032) % 28 ? "을" : "를";
  if (!/^\d+(\.\d+)?$/.test(s)) return { error: `${label}${josa} 숫자로 넣어 주십시오.` };
  const n = Number(s);
  if (whole && !Number.isInteger(n)) return { error: `${label}${josa} 소수점 없이 넣어 주십시오.` };
  if (n < min || n > max) return { error: `${label}: ${min.toLocaleString("ko-KR")}부터 ${max.toLocaleString("ko-KR")} 사이로 넣어 주십시오.` };
  return { n };
}
export function readPrice(get: (k: string) => unknown): { price?: Price; errors: Partial<Record<Key, string>> } {
  const out = {} as Price, errors: Partial<Record<Key, string>> = {};
  for (const f of FIELDS) { const r = readNumber(get(f.key), f.label, f.max, f.unit === "원", f.key === "price" ? 100 : 0); if ("error" in r) errors[f.key] = r.error; else out[f.key] = r.n; }
  return Object.keys(errors).length ? { errors } : { price: out, errors };
}
export const won = (n: number) => `${Math.round(n).toLocaleString("ko-KR")}원`;
