import assert from "node:assert/strict";
import test from "node:test";
import { draft, origin, readInfo, shot, toText } from "../lib/info.ts";
import { points } from "../lib/sale.ts";
test("설명에서 글자만 남긴다", () => {
  assert.equal(toText("<style>.a{color:red}</style><p>면 100% &amp; 튼튼</p><div>크기<br>10cm</div><script>alert(1)</script><!-- 숨김 -->"), "면 100% & 튼튼\n크기\n10cm");
  assert.equal(toText("&lt;p&gt;면 소재&lt;/p&gt;"), "면 소재"); assert.equal(toText("<table><tr><td>재질</td><td>면</td></tr></table>"), "재질 면");
  assert.equal(toText("좋은 비누\n문의 02-1234-5678\nhttps://a.com\n도매꾹 최저 판매가 준수\n좋은 비누"), "좋은 비누"); assert.equal(toText(undefined), ""); assert.equal(toText("<img src=x onerror=alert(1)>"), "");
  assert.ok(toText("가나다라\n".repeat(1) + Array.from({ length: 900 }, (_, i) => `줄 ${i}`).join("\n")).length <= 1500);
});
const raw = { desc: { license: { usable: "true", msg: "상품 판매 목적으로만 허용" }, comment: { memo: "1월 3일까지 배송이 늦습니다" }, contents: { item: '<p>손에 맞는 수세미</p><img src="//cdn1.domeggook.com/a.jpg"><img data-src=\'https://evil.example/b.jpg\'>' } },
  detail: { size: "12 x 9cm", weight: "0", country: "대한민국", manufacturer: "상세설명참조", model: "-", infoDuty: { type: "기타", item: [{ type: "item", name: "재질", desc: "삼베 100%" }, { type: "item", name: "A/S 책임자와 전화번호", desc: "02-111-2222" }, { type: "item", name: "품명", desc: "상품 상세설명 참조" }, { type: "transaction", name: "교환", desc: "7일" }] } }, return: { deliAmt: "3,000" } };
test("제품 정보 읽기", () => {
  const i = readInfo(raw);
  assert.deepEqual(i.facts, [{ k: "크기", v: "12 x 9cm" }, { k: "원산지", v: "대한민국" }, { k: "재질", v: "삼베 100%" }]); assert.deepEqual([i.text, i.photos, i.shots, i.back, i.memo], ["손에 맞는 수세미", ["https://cdn1.domeggook.com/a.jpg"], 2, 3000, "1월 3일까지 배송이 늦습니다"]);
  assert.deepEqual(readInfo({}), { facts: [], text: "", photos: [], shots: 0, back: null, memo: "", license: "" }); assert.equal(readInfo({ detail: { infoDuty: { item: { type: "item", name: "재질", desc: "면" } } } }).facts.length, 1);
});
test("실제 도매매 표기 다듬기", () => {
  assert.equal(toText("<table><tr><th>상품재질</th><td>천연수세미</td></tr><tr><th>배송기일</th><td>3일</td></tr></table>"), "상품재질: 천연수세미");
  assert.equal(origin("수입산_아시아_중국"), "중국"); assert.equal(origin("국산_경기도_시흥시"), "국산(경기도 시흥시)"); assert.equal(origin("대한민국"), "대한민국"); assert.equal(origin(undefined), "");
  assert.deepEqual(readInfo({ detail: { size: "0.2", weight: "1000", country: "수입산_아시아_중국", manufacturer: "병행수입", model: "901m_195491", infoDuty: { item: [{ type: "item", name: "제조국 또는 원산지", desc: "중국" }] } } }).facts, [{ k: "원산지", v: "중국" }]);
  assert.equal(shot("http://gi.esmplus.com/a/b.jpg"), "https://gi.esmplus.com/a/b.jpg"); assert.equal(shot("https://evil-esmplus.com/a.jpg"), ""); assert.equal(shot("javascript:alert(1)"), "");
});
test("판매 글 초안: 허용하지 않은 설명은 넣지 않는다", () => { const i = readInfo(raw); assert.equal(draft("수세미", i, true), "수세미\n손에 맞는 수세미\n크기: 12 x 9cm\n원산지: 대한민국\n재질: 삼베 100%"); assert.ok(!draft("수세미", i, false).includes("손에 맞는")); assert.equal(draft("수세미", null, true), "수세미"); });
test("가격을 저장하기 전에는 확인 전이다", () => { const p = { price: 10000, supply: 3000, ship: 3000, pack: 0, fee: 6, ad: 0, ret: 2 }, ok = (o: object) => points({ ...p, ...o }, 15, "2027-01-02").find((x) => x.name === "가격")!.ok; assert.equal(ok({ priced: false }), false); assert.equal(ok({ priced: true }), true); assert.equal(ok({}), true); });
