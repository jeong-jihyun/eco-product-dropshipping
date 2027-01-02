/** 판매처 주문 파일의 열을 알아내고, 주문을 공급사별 상자로 묶는 규칙. 화면과 서버가 함께 쓴다. */
export const MARKETS = { smart: "스마트스토어", coupang: "쿠팡", st11: "11번가", esm: "G마켓, 옥션", etc: "그 밖의 판매처" } as const;
export type Market = keyof typeof MARKETS;
export const COLS = [
  ["no", "주문번호", true, ["주문번호", "주문코드", "주문no"]], ["line", "상품별 주문번호", false, ["상품주문번호", "주문순번", "주문상세번호", "옵션id"]],
  ["title", "상품 이름", true, ["상품명", "등록상품명", "노출상품명(옵션명)", "노출상품명", "상품이름", "품명"]], ["option", "옵션", false, ["옵션정보", "등록옵션명", "주문옵션", "옵션", "옵션명", "선택옵션"]],
  ["code", "판매자 상품코드", false, ["판매자상품코드", "업체상품코드", "판매자관리코드", "자체상품코드", "상품코드"]], ["qty", "수량", true, ["수량", "구매수(수량)", "구매수", "주문수량"]],
  ["pay", "결제 금액", false, ["최종상품별총주문금액", "상품별총주문금액", "결제액", "주문금액", "판매금액", "결제금액", "총주문금액"]],
  ["name", "받는 사람", true, ["수취인명", "수취인이름", "수취인", "수령인명", "수령인", "수령자명", "수령자", "받는사람", "받는분", "받는사람명", "받는분성명"]],
  ["tel", "전화번호", true, ["수취인연락처1", "수취인휴대폰", "수취인휴대폰번호", "수령인휴대폰", "수령인휴대폰번호", "수령자휴대폰번호", "휴대폰번호", "휴대폰", "핸드폰번호", "수취인전화번호", "수취인연락처", "받는사람전화번호", "받는사람연락처", "받는분전화번호", "연락처"]],
  ["tel2", "다른 전화번호", false, ["수취인연락처2", "수령인전화번호", "수령자전화번호", "전화번호"]], ["zip", "우편번호", false, ["우편번호", "수취인우편번호", "배송지우편번호", "받는사람우편번호"]],
  ["addr", "주소", true, ["통합배송지", "수취인주소", "수령인주소", "수령자주소", "받는사람주소", "받는분주소", "배송지주소", "배송지", "주소", "기본배송지", "기본주소"]], ["addr2", "상세 주소", false, ["상세배송지", "상세주소"]],
  ["msg", "배송 메시지", false, ["배송메세지", "배송메시지", "배송시요구사항", "배송요청사항", "배송시요청사항", "배송시유의사항"]], ["date", "주문한 날", false, ["결제일", "주문일시", "주문일", "결제일시", "결제완료일"]], ["status", "취소 상태", false, ["클레임상태", "주문상태", "취소상태"]],
] as const;
export type Col = (typeof COLS)[number][0];
export type Map_ = Partial<Record<Col, number>>;
export const norm = (s: string) => s.toLowerCase().replace(/[\s_\-:*.\[\]]/g, "");
export type Head = { at: number; market: Market; map: Map_; lack: string[] };
export function mapRow(row: string[]): Map_ {
  const h = row.map(norm), out: Map_ = {};
  for (const [k, , , names] of COLS) { const n = names.find((x) => h.includes(x)); if (n) out[k] = h.indexOf(n); }
  if (out.tel === undefined && out.tel2 !== undefined) { out.tel = out.tel2; delete out.tel2; }
  if (out.addr2 !== undefined && !/^기본/.test(h[out.addr ?? -1] ?? "") && h[out.addr ?? -1] !== "주소") delete out.addr2;
  return out;
}
export const lacks = (m: Map_) => COLS.filter(([k, , must]) => must && m[k] === undefined).map(([, n]) => n);
const market = (row: string[]): Market => { const h = new Set(row.map(norm)), has = (...x: string[]) => x.some((y) => h.has(y)); return has("묶음배송번호", "업체상품코드", "노출상품id") ? "coupang" : has("장바구니번호", "판매아이디", "판매자관리코드", "수령인명") ? "esm" : has("주문순번") ? "st11" : has("상품주문번호") ? "smart" : "etc"; };
/** 안내문이 위에 있는 파일이 있어 앞 20줄 가운데 가장 많이 알아본 줄을 머리글로 본다. */
export function findHead(rows: string[][]): Head | null {
  let best: Head | null = null, top = 0;
  rows.slice(0, 20).forEach((r, at) => { const map = mapRow(r), n = Object.keys(map).length; if (n > top) { top = n; best = { at, map, market: market(r), lack: lacks(map) }; } });
  if (best && top >= 3) return best;
  const at = rows.findIndex((r) => r.filter(Boolean).length >= 4);
  return at < 0 ? null : { at, map: {}, market: "etc", lack: lacks({}) };
}
export type Who = { name: string; tel: string; tel2: string; zip: string; addr: string; msg: string };
export type Line = { no: string; line: string; title: string; option: string; code: string; qty: number; pay: number | null; date: string; who: Who };
/** 엑셀이 지운 앞자리 0을 되살린다. */
export const phone = (s: string) => { let d = s.replace(/[^\d+]/g, ""); if (/^\+82/.test(d)) d = "0" + d.slice(3).replace(/^0/, ""); if (/^(1[016-9]\d{7,8}|[2-7]\d{7,9}|50\d{8,10})$/.test(d)) d = "0" + d; return /^02\d{7,8}$/.test(d) ? d.replace(/^(02)(\d{3,4})(\d{4})$/, "$1-$2-$3") : /^050\d{8,9}$/.test(d) ? d.replace(/^(050\d)(\d{3,4})(\d{4})$/, "$1-$2-$3") : /^0\d{9,10}$/.test(d) ? d.replace(/^(\d{3})(\d{3,4})(\d{4})$/, "$1-$2-$3") : s.trim(); };
const num = (s: string) => { const n = Number(s.replace(/[,원개\s]/g, "")); return s.trim() && Number.isFinite(n) ? n : null; };
const zip = (s: string) => { const d = s.replace(/\D/g, ""); return d.length === 4 ? "0" + d : d.length === 5 ? d : d.length === 6 ? `${d.slice(0, 3)}-${d.slice(3)}` : ""; };
export type Read = { lines: Line[]; off: number; bad: { row: number; why: string }[] };
export function readLines(rows: string[][], head: Head): Read {
  const out: Read = { lines: [], off: 0, bad: [] }, seen = new Map<string, number>();
  rows.slice(head.at + 1).forEach((r, i) => {
    const v = (k: Col) => { const c = head.map[k]; return c === undefined ? "" : (r[c] ?? "").trim(); }, row = head.at + 2 + i;
    if (!r.some(Boolean) || (!v("no") && !v("title"))) return;
    if (/취소|반품|교환|환불/.test(v("status")) && !/철회|거부|미/.test(v("status"))) { out.off++; return; }
    const miss = COLS.filter(([k, , must]) => must && !v(k)).map(([, n]) => n), qty = num(v("qty"));
    if (v("no").startsWith("\u0000") || v("line").startsWith("\u0000") || /^\d(\.\d+)?e\+\d+$/i.test(v("no") + "") || /^\d(\.\d+)?e\+\d+$/i.test(v("line"))) { out.bad.push({ row, why: "주문번호의 뒷자리가 엑셀에서 지워졌습니다. 판매처에서 새로 내려받은 파일을 그대로 올려 주십시오." }); return; }
    if (miss.length) { out.bad.push({ row, why: `${miss.join(", ")} 칸이 비어 있습니다.` }); return; }
    if (!qty || !Number.isInteger(qty) || qty < 1 || qty > 9999) { out.bad.push({ row, why: "수량이 숫자가 아닙니다." }); return; }
    const base = v("line") || `${v("title")}|${v("option")}`, n = seen.get(v("no") + base) ?? 0; seen.set(v("no") + base, n + 1);
    out.lines.push({ no: v("no"), line: n ? `${base}#${n + 1}` : base, title: v("title"), option: v("option"), code: v("code"), qty, pay: num(v("pay")), date: v("date"), who: { name: v("name"), tel: phone(v("tel")), tel2: phone(v("tel2")), zip: zip(v("zip")), addr: [v("addr"), v("addr2")].filter(Boolean).join(" "), msg: v("msg") } });
  });
  return out;
}
/** 묶기 */
export type Goods = { id: string; name: string; supplier: string; supply: number; ship: number; merge: boolean | "y" | "n" | "c"; unit?: number };
export type Order = { id: string; market: Market; no: string; option: string; qty: number; per: number; pid: string | null; gid: string | null; split?: boolean };
export const canMerge = (g: Pick<Goods, "merge">) => g.merge === true || g.merge === "y";
export type Box<T extends Order> = { key: string; supplier: string; lines: { o: T; g: Goods }[]; goods: number; ship: number; saved: number };
/** 공급사와 받는 사람이 같고 묶음배송이 되는 상품만 한 상자. 따로 보내기로 한 줄은 제 상자를 쓴다. */
export function pack<T extends Order>(orders: T[], goods: Map<string, Goods>): Box<T>[] {
  const m = new Map<string, Box<T>>();
  for (const o of orders) {
    const g = o.pid ? goods.get(o.pid) : undefined; if (!g) continue;
    const key = canMerge(g) && o.gid && !o.split ? `${g.supplier}|${o.gid}` : o.id, b = m.get(key) ?? { key, supplier: g.supplier, lines: [], goods: 0, ship: 0, saved: 0 };
    b.lines.push({ o, g }); m.set(key, b);
  }
  return [...m.values()].map((b) => { const fees = b.lines.map((x) => x.g.ship), ship = Math.max(...fees); return { ...b, goods: b.lines.reduce((a, x) => a + x.g.supply * x.o.qty * x.o.per, 0), ship, saved: fees.reduce((a, x) => a + x, 0) - ship }; });
}
/** 저장한 연결, 판매자 상품코드, 똑같은 이름 차례로 내 상품을 찾는다. */
export function guess(l: { title: string; code: string }, goods: Goods[], linked?: { pid: string; per: number } | null): { pid: string; per: number } | null {
  if (linked && goods.some((g) => g.id === linked.pid)) return linked;
  const n = /^d?(\d{5,12})$/i.exec(l.code.trim())?.[1], g = (n && goods.find((x) => x.id === `d${n}`)) || (() => { const x = goods.filter((y) => norm(y.name) === norm(l.title)); return x.length === 1 ? x[0] : undefined; })();
  return g ? { pid: g.id, per: 1 } : null;
}
/** 발주서 */
export type Out = { no: string; item: string; name: string; option: string; qty: number; who: Who; market: string; box: number; sender: string };
export const FILL = [["no", "주문번호", ["주문번호", "마켓주문번호", "주문코드", "관리번호", "주문관리번호"]], ["item", "도매꾹 상품번호", ["상품번호", "도매꾹상품번호", "도매매상품번호", "상품코드", "제품코드", "제품번호"]], ["goods", "상품 이름", ["상품명", "제품명", "상품이름"]], ["option", "옵션", ["옵션", "옵션명", "옵션정보", "주문옵션", "상품옵션", "선택옵션"]], ["qty", "수량", ["수량", "주문수량", "구매수량"]], ["name", "받는 사람", ["수령자명", "수령자", "수령인", "수령인명", "수취인", "수취인명", "받는사람", "받는분", "받는사람명", "받으시는분", "수령자이름"]], ["tel", "전화번호", ["수령자휴대폰", "수령자휴대폰번호", "수령자핸드폰", "수령자연락처", "휴대폰", "휴대폰번호", "핸드폰", "핸드폰번호", "연락처", "연락처1", "수취인연락처", "수취인휴대폰", "수령인휴대폰", "받는사람연락처", "받는사람휴대폰"]], ["tel2", "다른 전화번호", ["수령자전화번호", "전화번호", "연락처2", "수취인전화번호", "추가연락처", "수령인전화번호"]], ["zip", "우편번호", ["우편번호", "수령자우편번호", "수취인우편번호", "배송지우편번호"]], ["addr", "주소", ["주소", "수령자주소", "수취인주소", "배송지", "배송지주소", "수령인주소", "배송주소", "받는사람주소"]], ["msg", "배송 메시지", ["배송메세지", "배송메시지", "배송요청사항", "배송시요청사항", "요청사항", "전달사항", "배송메모", "배송요구사항"]], ["sender", "보내는 사람", ["보내는사람", "보내는분", "발송인", "발송자명", "쇼핑몰명", "보내는사람명", "발신자명"]], ["market", "판매처 이름", ["판매처", "마켓", "마켓명", "쇼핑몰", "판매마켓"]]] as const;
export type Fill = (typeof FILL)[number][0];
/** 열마다 채울 것. "=글자"면 모든 줄에 그 글자를 넣는다. */
export type Form = { sheet: string; head: number; start: number; names: string[]; cols: string[] };
export const isFill = (s: string) => s === "" || (s.startsWith("=") && s.length <= 60) || FILL.some(([k]) => k === s);
export function guessForm(tables: { sheet: string; rows: string[][] }[]): Form | null {
  let best: Form | null = null, top = 1;
  for (const t of tables) t.rows.slice(0, 20).forEach((r, head) => {
    const used = new Set<string>(), cols = r.map((c) => { const h = norm(c).replace(/\((필수|선택).*\)|\(필수\)|필수$/g, ""), f = FILL.find(([k, , n]) => !used.has(k) && (n as readonly string[]).includes(h)); if (f) used.add(f[0]); return f?.[0] ?? ""; });
    if (used.size > top) { top = used.size; let end = r.length; while (end && !r[end - 1]) end--; best = { sheet: t.sheet, head, start: head + 1, names: r.slice(0, end), cols: cols.slice(0, end) }; }
  });
  return best;
}
export const cellOf = (k: string, o: Out): string | number => k.startsWith("=") ? k.slice(1) : k === "qty" ? o.qty : k === "goods" ? o.name : k === "no" || k === "item" || k === "option" || k === "market" || k === "sender" ? o[k] : k in o.who ? o.who[k as keyof Who] : "";
export const PLAIN = ["상자", "주문번호", "도매꾹 상품번호", "상품", "옵션", "수량", "받는 사람", "전화번호", "다른 전화번호", "우편번호", "주소", "배송 메시지"];
export const plainRow = (o: Out): (string | number)[] => [o.box, o.no, o.item, o.name, o.option, o.qty, o.who.name, o.who.tel, o.who.tel2, o.who.zip, o.who.addr, o.who.msg];
