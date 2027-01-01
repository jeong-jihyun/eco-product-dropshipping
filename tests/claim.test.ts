import assert from "node:assert/strict";
import test from "node:test";
import { check, cut, diff, keep, sentences } from "../lib/claim.ts";
import { content, points, saleState } from "../lib/sale.ts";
const words = (t: string) => check(t).map((h) => h.word), kinds = (t: string) => check(t).map((h) => h.kind);
test("환경 표현을 찾는다", () => {
  assert.deepEqual(words("100% 친환경 무독성 수세미"), ["100% 친환경", "무독성"]);
  for (const [t, k] of [["환경표지 인증 제품", "인증 마크"], ["친환경 인증을 받았어요", "인증 마크"], ["탄소 중립 공정", "탄소"], ["완전 분해됩니다", "분해"], ["생분해성 봉투", "분해"], ["재활용 원료", "재활용"], ["BPA 프리 용기", "없음 표현"], ["유해물질 불검출", "없음 표현"], ["천연 수세미", "원료"], ["오존층을 지켜요", "오존층"], ["에너지 절감", "에너지"], ["플라스틱 사용을 줄인 포장", "줄임 표현"], ["일반 세제보다 좋아요", "비교"], ["전문가가 추천한 비누", "추천·인용"], ["친환경 기업이 만든", "회사 홍보"], ["지구를 생각한", "넓은 표현"]]) assert.ok(kinds(t).includes(k), `${t}: ${kinds(t)}`);
});
test("평범한 말은 지나친다", () => { for (const t of ["튼튼한 에코백", "무지에코백/에코가방/숄더백", "직접 그린 그림", "프리사이즈 앞치마", "순면 100% 행주", "기름때를 분해해요", "배송비 무료", "물 빠짐이 좋아요", "데코 스티커"]) assert.deepEqual(words(t), [], t); });
test("실제 도매매 상품 이름", () => {
  for (const [n, w] of [["옛날무공해 재활용비누1p 설거지비누", ["무공해", "재활용"]], ["물빠짐 봉투 30P 생분해봉투", ["생분해"]], ["식물 천연수세미 2p 주방천연수세미", ["천연"]], ["대나무 칫솔 가정용품 친환경 대나무 머리", ["친환경"]], ["은망사 수세미 2매입 삼베수세미 노스크래치수세미", []], ["태국 나라야 접이식 장바구니 플라워 시장가방", []], ["다용도 실리콘랩 세트 6p 다회용랩", []]] as [string, string[]][]) assert.deepEqual(words(n), w, n);
});
test("문장 나누기와 지우기", () => {
  assert.deepEqual(sentences("길이 3.5cm예요. 친환경이에요!\n손에 맞아요").map((x) => x.s), ["길이 3.5cm예요.", "친환경이에요!", "손에 맞아요"]);
  assert.equal(cut("길이 3.5cm예요. 친환경이에요!\n손에 맞아요", "친환경이에요!"), "길이 3.5cm예요.\n손에 맞아요");
  assert.equal(cut("친환경이에요.", "친환경이에요."), ""); assert.equal(cut("가\n친환경\n나", "친환경"), "가\n나");
});
test("근거는 그 문장에만 붙는다", () => {
  const p = [{ word: "천연", sentence: "천연 수세미", doc: "시험 1" }];
  assert.equal(check("천연 수세미", p)[0].doc, "시험 1"); assert.equal(keep("천연 비누", p).length, 0); assert.equal(check("천연 수세미\n천연 비누", p).filter((h) => !h.doc).length, 1);
  assert.deepEqual(diff("가. 나.", "가. 다."), { out: ["나."], in: ["다."] });
});
const T = "2027-01-01", good = { price: 10000, supply: 3000, ship: 3000, pack: 0, fee: 6, ad: 0, ret: 2, cert: { mode: "none" as const }, claim: { text: "손에 맞아요", proofs: [], checkedAt: "a" } };
test("승인 조건", () => {
  assert.equal(saleState(good, 15, T).step, "ready");
  const lack = (o: object, min = 15) => points({ ...good, ...o }, min, T).filter((x) => !x.ok).map((x) => x.name);
  assert.deepEqual(lack({ cert: null, claim: null }), ["인증", "문구"]); assert.deepEqual(lack({ claim: { text: "친환경", proofs: [], checkedAt: "" } }), ["문구"]); assert.deepEqual(lack({}, 60), ["가격"]); assert.deepEqual(lack({ minResale: 12000 }), ["가격"]);
  assert.deepEqual(lack({ cert: { mode: "ok", by: "me", no: "1", end: "2026-12-31" } }), ["인증"]); assert.deepEqual(lack({ cert: { mode: "ok", by: "me", no: "1", end: T } }), []); assert.deepEqual(lack({ cert: { mode: "ok", no: "1" } }), ["인증"]); assert.deepEqual(lack({ cert: { mode: "diff" } }), ["인증"]);
  const on = { ...good, approval: { at: "", by: "" } }; assert.equal(saleState(on, 15, T).step, "on"); assert.equal(saleState(on, 60, T).step, "again"); assert.equal(saleState({ ...good, recheck: true }, 15, T).step, "again");
});
test("확인한 날만 바뀌면 같은 내용이다", () => {
  const c = { mode: "ok" as const, no: "1", end: "2028-01-01" };
  assert.equal(content({ ...good, cert: { ...c, checkedAt: "1" } }), content({ ...good, cert: { end: c.end, no: "1", mode: "ok", checkedAt: "2" } })); assert.notEqual(content(good), content({ ...good, price: 9900 }));
});
