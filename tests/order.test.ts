import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import * as X from "@e965/xlsx";
import { BookError, fillBook, newBook, openBook, tables } from "../lib/book.ts";
import { cellOf, findHead, guess, guessForm, pack, phone, PLAIN, plainRow, readLines, type Goods, type Order, type Out } from "../lib/order.ts";
const crypt = createRequire(import.meta.url)("officecrypto-tool") as { encrypt(b: Buffer, o: { password: string; type?: string }): Buffer };
const SMART = [["다운로드 받은 파일로 '엑셀 일괄발송' 처리하는 방법은 안내를 확인하십시오"], ["상품주문번호", "주문번호", "주문상태", "클레임상태", "구매자명", "수취인명", "상품명", "옵션정보", "수량", "최종 상품별 총 주문금액", "판매자 상품코드", "수취인연락처1", "수취인연락처2", "통합배송지", "기본배송지", "상세배송지", "구매자연락처", "우편번호", "배송메세지"],
  ["2027010211112222", "2027010299998888", "발주확인", "", "구매 씨", "김하늘", "면 에코백", "색상: 흰색", "2", "28000", "66203788", "010-0000-1111", "", "예시시 나무로 1 101호", "예시시 나무로 1", "101호", "010-9999-9999", "01234", "문 앞"],
  ["2027010211112223", "2027010299998888", "발주확인", "취소요청", "구매 씨", "김하늘", "비누", "", "1", "5000", "", "010-0000-1111", "", "예시시 나무로 1 101호", "", "", "", "01234", ""]];
const book = (rows: unknown[][]) => { const w = X.utils.book_new(); X.utils.book_append_sheet(w, X.utils.aoa_to_sheet(rows), "발주발송관리"); return Buffer.from(X.write(w, { type: "buffer", bookType: "xlsx" })); };
const read = (b: Uint8Array, pw?: string) => { const t = tables(openBook(b, pw))[0].rows, h = findHead(t)!; return { h, ...readLines(t, h) }; };
test("스마트스토어: 안내 줄을 건너뛰고, 구매자가 아니라 받는 사람을 읽고, 취소는 뺀다", () => {
  const r = read(new Uint8Array(book(SMART))); assert.equal(r.h.market, "smart"); assert.deepEqual(r.h.lack, []); assert.equal(r.off, 1); assert.equal(r.lines.length, 1);
  const l = r.lines[0]; assert.equal(l.line, "2027010211112222"); assert.equal(l.who.name, "김하늘"); assert.equal(l.who.tel, "010-0000-1111"); assert.equal(l.who.addr, "예시시 나무로 1 101호"); assert.equal(l.who.zip, "01234"); assert.equal(l.qty, 2); assert.equal(l.pay, 28000); assert.equal(l.code, "66203788");
});
test("비밀번호가 걸린 파일: 두 가지 방식, 틀린 비밀번호, 한글 비밀번호", () => {
  for (const type of ["agile", "standard"]) for (const pw of ["1234", "비밀 a!9"]) {
    const b = new Uint8Array(crypt.encrypt(book(SMART), type === "standard" ? { password: pw, type } : { password: pw }));
    assert.equal(read(b, pw).lines.length, 1, type); assert.throws(() => openBook(b), (e) => e instanceof BookError && e.kind === "locked"); assert.throws(() => openBook(b, "x"), (e) => e instanceof BookError && e.kind === "wrong");
  }
});
test("쿠팡, 11번가, G마켓 머리글", () => {
  const c = read(new Uint8Array(book([["번호", "묶음배송번호", "주문번호", "등록상품명", "등록옵션명", "노출상품명(옵션명)", "옵션ID", "업체상품코드", "결제액", "구매수(수량)", "구매자", "구매자전화번호", "수취인이름", "수취인전화번호", "우편번호", "수취인 주소", "배송메세지"], [1, 501, 8001, "칫솔", "4개", "칫솔, 4개", 77, "A1", 5900, 1, "구매", "010-9", "박도윤", "0502-123-4567", 4524, "바다로 2", ""]])));
  assert.equal(c.h.market, "coupang"); assert.equal(c.lines[0].title, "칫솔"); assert.equal(c.lines[0].who.zip, "04524"); assert.equal(c.lines[0].who.tel, "0502-123-4567"); assert.equal(c.lines[0].line, "77");
  const s = read(new Uint8Array(book([["주문번호", "주문순번", "상품명", "옵션", "수량", "수취인", "휴대폰번호", "전화번호", "우편번호", "주소", "배송메시지"], ["1", "1", "비누", "", "3", "이서아", 1000003333, "", "01234", "구름로", ""]]))); assert.equal(s.h.market, "st11"); assert.equal(s.lines[0].who.tel, "010-0000-3333");
  const e = read(new Uint8Array(book([["판매아이디", "주문번호", "상품명", "수량", "수령인명", "수령인 휴대폰", "수령인 전화번호", "우편번호", "주소", "배송시 요구사항"], ["a", "1", "비누", "3", "이서아", "01000003333", "02-000-1111", "01234", "구름로", "빨리"]]))); assert.equal(e.h.market, "esm"); assert.equal(e.lines[0].who.tel2, "02-000-1111"); assert.equal(e.lines[0].who.msg, "빨리");
});
test("CSV(EUC-KR), 이름만 xls인 웹 표, 모르는 머리글", () => {
  const euc = new Uint8Array([0xc1, 0xd6, 0xb9, 0xae, 0xb9, 0xf8, 0xc8, 0xa3, 0x2c, 0x61, 0x0a, 0x30, 0x31, 0x32, 0x2c, 0x62]); assert.deepEqual(tables(openBook(euc))[0].rows, [["주문번호", "a"], ["012", "b"]]);
  const html = new TextEncoder().encode("<html><table><tr><td>주문번호</td><td>수량</td></tr><tr><td>00123456789012345678</td><td>1</td></tr></table></html>"); assert.equal(tables(openBook(html))[0].rows[1][0], "00123456789012345678");
  const h = findHead([["", ""], ["a", "b", "c", "d"], ["1", "2", "3", "4"]])!; assert.equal(h.at, 1); assert.ok(h.lack.length >= 6); assert.throws(() => openBook(new Uint8Array([0, 1, 2])));
});
test("잘못된 줄은 이유를 알린다: 깨진 주문번호, 빈 주소, 수량", () => {
  const H = ["주문번호", "상품명", "수량", "수취인명", "휴대폰번호", "주소"], r = read(new Uint8Array(book([H, [2.0270102111122222e15 * 10, "a", 1, "가", "010", "나"], ["1", "a", 1, "가", "010", ""], ["2", "a", "두개", "가", "010", "나"], ["3", "a", 1, "가", "010-0000-0000", "나"], ["3", "a", 1, "가", "010-0000-0000", "나"]])));
  assert.equal(r.bad.length, 3); assert.match(r.bad[0].why, /뒷자리/); assert.match(r.bad[1].why, /주소/); assert.deepEqual(r.lines.map((l) => l.line), ["a|", "a|#2"]);
});
test("전화번호 모양", () => { assert.equal(phone("1012345678"), "010-1234-5678"); assert.equal(phone("+82 10-1234-5678"), "010-1234-5678"); assert.equal(phone("021234567"), "02-123-4567"); assert.equal(phone("050212345678"), "0502-1234-5678"); assert.equal(phone(""), ""); assert.equal(phone("031-123-4567"), "031-123-4567"); });
const G = (id: string, supplier: string, supply: number, ship: number, merge: Goods["merge"] = "y"): Goods => ({ id, name: id, supplier, supply, ship, merge }), O = (id: string, pid: string | null, gid: string | null, qty = 1, x: Partial<Order> = {}): Order => ({ id, market: "smart", no: id, option: "", qty, per: 1, pid, gid, ...x });
test("묶기: 공급사와 받는 사람이 같고 묶음배송이 될 때만", () => {
  const g = new Map([G("d1", "초록", 3200, 3000), G("d2", "초록", 1800, 2500), G("d3", "초록", 100, 3000, "n"), G("d4", "푸른", 2400, 3000), G("d5", "초록", 100, 3000, "c")].map((x) => [x.id, x]));
  const b = pack([O("1", "d1", "A", 2), O("2", "d2", "A"), O("3", "d3", "A"), O("4", "d4", "A"), O("5", "d1", "B"), O("6", null, "A"), O("7", "d5", "A"), O("8", "d2", "A", 1, { split: true }), O("9", "d2", null, 2, { per: 3 })], g);
  assert.equal(b.length, 7); assert.equal(b[0].lines.length, 2); assert.equal(b[0].goods, 8200); assert.equal(b[0].ship, 3000); assert.equal(b[0].saved, 2500); assert.equal(b[6].goods, 10800);
});
test("상품 찾기: 저장한 연결, 상품코드, 같은 이름", () => {
  const g = [G("d66203788", "a", 1, 1), { ...G("d100000", "a", 1, 1), name: "면 에코백" }]; assert.equal(guess({ title: "x", code: "66203788" }, g)?.pid, "d66203788"); assert.equal(guess({ title: "면  에코백", code: "" }, g)?.pid, "d100000"); assert.equal(guess({ title: "x", code: "" }, g), null);
  assert.deepEqual(guess({ title: "x", code: "66203788" }, g, { pid: "d100000", per: 3 }), { pid: "d100000", per: 3 }); assert.equal(guess({ title: "x", code: "" }, g, { pid: "d9", per: 1 }), null);
});
test("도매꾹 양식 채우기: 머리글은 두고 예시는 지우고 0과 수식 글자를 지킨다", () => {
  const f = new Uint8Array(book([["일괄주문 안내"], ["상품번호", "옵션", "수량", "수령자명", "휴대폰번호", "우편번호", "주소", "배송비"], ["예시1", "", 1, "홍길동", "", "", "", ""], ["예시2", "", 1, "홍길동", "", "", "", ""], ["예시3"]])), form = guessForm(tables(openBook(f)))!;
  assert.equal(form.start, 2); assert.deepEqual(form.cols, ["item", "option", "qty", "name", "tel", "zip", "addr", ""]); form.cols[7] = "=선불";
  const o: Out = { no: "1", item: "66203788", name: "수세미", option: "=1+1", qty: 2, who: { name: "김하늘", tel: "010-0000-1111", tel2: "", zip: "01234", addr: "나무로", msg: "" }, market: "쿠팡", box: 1, sender: "가게" };
  for (const ext of ["xlsx", "xls"]) { const w = openBook(fillBook(f, form.sheet, form.start, [form.cols.map((c) => cellOf(c, o))], ext)), t = tables(w)[0].rows; assert.equal(t.length, 3); assert.equal(t[0][0], "일괄주문 안내"); assert.deepEqual(t[2], ["66203788", "=1+1", "2", "김하늘", "010-0000-1111", "01234", "나무로", "선불"]); assert.ok(!(w.Sheets[form.sheet].B3 as X.CellObject).f); }
  assert.deepEqual(tables(openBook(newBook(PLAIN, [plainRow(o)])))[0].rows[1].slice(0, 6), ["1", "1", "66203788", "수세미", "=1+1", "2"]); assert.equal(guessForm([{ sheet: "a", rows: [["x", "y"]] }]), null);
});
