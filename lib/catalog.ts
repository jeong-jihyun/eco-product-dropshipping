/** 1단계 연습용 상품. 2단계에서 도매꾹 검색 결과로 바뀐다. */
export type Item = { id: string; img: string; name: string; supplier: string; area: string; merge: boolean; photoOk: boolean; supply: number; ship: number; cat: string };
const A = { supplier: "바른생활 도매", area: "출고지 1", merge: true }, B = { ...A, area: "출고지 2" }, C = { supplier: "오늘의 소재", area: "출고지 7", merge: false };
const base = { ship: 3000, photoOk: true };
export const CATALOG: Item[] = [
  { id: "p1", img: "bar", name: "고체 샴푸바 80g", supply: 6800, cat: "욕실", ...base, ...A },
  { id: "p2", img: "brush", name: "대나무 칫솔 4개입", supply: 3600, cat: "욕실", ...base, ...A },
  { id: "p3", img: "wrap", name: "밀랍 랩 3장", supply: 5200, cat: "주방", ...base, ...C },
  { id: "p4", img: "bag", name: "면 장바구니", supply: 3200, cat: "장보기", ...base, ...B },
  { id: "p5", img: "loofah", name: "천연 수세미 3개입", supply: 2700, cat: "설거지", ...base, ...C },
  { id: "p9", img: "soap", name: "고체 설거지 비누", supply: 3100, cat: "설거지", ...base, ...A },
];
export const CATS = [
  { name: "욕실", img: "t-bath", tone: "mint" }, { name: "주방", img: "t-kitchen", tone: "sun" },
  { name: "설거지", img: "t-dish", tone: "rose" }, { name: "장보기", img: "t-bag", tone: "lav" },
];
export const search = (q: string, cat: string) => CATALOG.filter((m) => m.name.replace(/\s/g, "").includes(q.replace(/\s/g, "")) && (!cat || m.cat === cat));
