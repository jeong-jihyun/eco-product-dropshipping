import assert from "node:assert/strict";
import test from "node:test";
import { isInner, pubUrl } from "../lib/fetch-shot.ts";
import { origin, readInfo, toText } from "../lib/info.ts";
import { cutDoc, docText, draftDoc, pics, readDoc, textDoc } from "../lib/page.ts";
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
  assert.deepEqual(i.facts, [{ k: "크기", v: "12 x 9cm" }, { k: "원산지", v: "대한민국" }, { k: "재질", v: "삼베 100%" }]); assert.deepEqual([i.text, i.photos, i.shots, i.back, i.memo], ["손에 맞는 수세미", ["https://cdn1.domeggook.com/a.jpg", "https://evil.example/b.jpg"], 2, 3000, "1월 3일까지 배송이 늦습니다"]);
  assert.deepEqual(readInfo({}), { facts: [], text: "", photos: [], shots: 0, back: null, memo: "", license: "", v: 2 }); assert.equal(readInfo({ detail: { infoDuty: { item: { type: "item", name: "재질", desc: "면" } } } }).facts.length, 1);
});
test("실제 도매매 표기 다듬기", () => {
  assert.equal(toText("<table><tr><th>상품재질</th><td>천연수세미</td></tr><tr><th>배송기일</th><td>3일</td></tr></table>"), "상품재질: 천연수세미");
  assert.equal(origin("수입산_아시아_중국"), "중국"); assert.equal(origin("국산_경기도_시흥시"), "국산(경기도 시흥시)"); assert.equal(origin("대한민국"), "대한민국"); assert.equal(origin(undefined), "");
  assert.deepEqual(readInfo({ detail: { size: "0.2", weight: "1000", country: "수입산_아시아_중국", manufacturer: "병행수입", model: "901m_195491", infoDuty: { item: [{ type: "item", name: "제조국 또는 원산지", desc: "중국" }] } } }).facts, [{ k: "원산지", v: "중국" }]);
  
});
test("판매 글 초안: 허용하지 않은 설명과 사진은 넣지 않는다", () => {
  const i = readInfo(raw), d = draftDoc("d1234", "수세미", i, true);
  assert.equal(docText(d), "수세미\n손에 맞는 수세미\n크기: 12 x 9cm\n원산지: 대한민국\n재질: 삼베 100%"); assert.equal(JSON.stringify(d).split("/api/shot/d1234/").length, 3);
  const no = draftDoc("d1234", "수세미", i, false); assert.ok(!docText(no).includes("손에 맞는") && !JSON.stringify(no).includes("shot")); assert.equal(docText(draftDoc("d1234", "수세미", null, true)), "수세미");
  assert.ok(!JSON.stringify(draftDoc("d1234", "a", { ...i, photos: ["http://a.com/notice.jpg"] }, true)).includes("shot"));
});
const P = (...text: string[]) => ({ type: "paragraph", content: text.map((t) => ({ type: "text", text: t })) }), J = (...content: unknown[]) => JSON.stringify({ type: "doc", content });
test("편집기 내용: 정해 둔 것만 남긴다", () => {
  assert.equal(readDoc("x", "d1234"), null); assert.equal(readDoc('{"type":"a"}', "d1234"), null); assert.equal(readDoc(J(P("가".repeat(130000))), "d1234"), null);
  const pic = "/api/pic/d1234/123e4567-e89b-12d3-a456-426614174000", d = readDoc(J({ type: "script", content: [P("x")] }, { type: "paragraph", attrs: { onclick: "x", textAlign: "center" }, content: [{ type: "text", text: "글", marks: [{ type: "link", attrs: { href: "javascript:1" } }, { type: "bold" }, { type: "textStyle", attrs: { color: "url(x)" } }] }] },
    { type: "shot", attrs: { src: "https://evil/a.jpg" } }, { type: "shot", attrs: { src: "/api/shot/d9999/1" } }, { type: "shot", attrs: { src: "/api/shot/d1234/1/../../x" } }, { type: "shot", attrs: { src: "/api/shot/d1234/1", w: 33, t: 0.2, b: "x", x: 1 } }, { type: "shot", attrs: { src: pic, t: 0.9, b: 0.9 } }), "d1234")!;
  assert.deepEqual(d.content, [{ type: "paragraph", attrs: { textAlign: "center" }, content: [{ type: "text", text: "글", marks: [{ type: "bold" }] }] }, { type: "shot", attrs: { src: "/api/shot/d1234/1", w: 100, t: 0.2, b: 0, l: 0, r: 0 } }, { type: "shot", attrs: { src: pic, w: 100, t: 0, b: 0, l: 0, r: 0 } }]);
  assert.deepEqual(pics(d), ["123e4567-e89b-12d3-a456-426614174000"]);
  let deep: unknown = P("깊은 글"); for (let i = 0; i < 12; i++) deep = { type: "bulletList", content: [{ type: "listItem", content: [P("칸" + i), deep] }] }; assert.ok(docText(readDoc(J(deep), "d1234")!).includes("깊은 글"));
  assert.equal(docText(readDoc(J({ type: "bulletList", content: [{ type: "listItem", content: [{ type: "heading", content: [{ type: "text", text: "제목" }] }] }] }), "d1234")!), "제목");
});
test("편집기 내용에서 한 문장만 지운다", () => {
  const d = readDoc(J(P("천연 ", "수세미입니다. 잘 ", "닦입니다."), P("천연 비누"), { type: "shot", attrs: { src: "/api/shot/d1234/0" } }), "d1234")!;
  assert.equal(docText(cutDoc(d, "천연 수세미입니다.")), "잘 닦입니다.\n천연 비누"); const c = cutDoc(d, "천연 비누"); assert.equal(docText(c), "천연 수세미입니다. 잘 닦입니다."); assert.equal(c.content!.length, 2); assert.equal(docText(cutDoc(d, "없는 글")), docText(d)); assert.equal(docText(cutDoc(textDoc("가"), "가")), "");
});
test("사진 주소: 내부망은 막는다", () => {
  for (const x of ["http://127.0.0.1/a.jpg", "http://[::1]/a", "http://localhost/a", "http://a.internal/x", "ftp://a.com/x", "http://a.com:8080/x", "http://u:p@a.com/x", "javascript:alert(1)", "/a.jpg"]) assert.equal(pubUrl(x), "", x);
  assert.equal(pubUrl("http://zentrade2.hgodo.com/a/1.jpg"), "http://zentrade2.hgodo.com/a/1.jpg"); for (const x of ["10.1.2.3", "169.254.169.254", "192.168.0.1", "::1", "fd00::1", "::ffff:127.0.0.1"]) assert.ok(isInner(x), x); assert.ok(!isInner("8.8.8.8"));
});
test("가격을 저장하기 전에는 확인 전이다", () => { const p = { price: 10000, supply: 3000, ship: 3000, pack: 0, fee: 6, ad: 0, ret: 2 }, ok = (o: object) => points({ ...p, ...o }, 15, "2027-01-02").find((x) => x.name === "가격")!.ok; assert.equal(ok({ priced: false }), false); assert.equal(ok({ priced: true }), true); assert.equal(ok({}), true); });
