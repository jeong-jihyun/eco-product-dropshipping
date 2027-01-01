import assert from "node:assert/strict";
import test from "node:test";
import { certState, daysLeft, isDay, sniff, today } from "../lib/cert.ts";
import { day, readList } from "../lib/ecolabel-read.ts";
const T = "2026-12-31", ok = (o = {}) => ({ mode: "ok" as const, by: "api" as const, no: "1", end: "2028-01-01", ...o });
test("인증 상태: 종료일 경계", () => {
  assert.equal(certState(ok(), 90, T).label, "인증 확인됨");
  assert.equal(certState(ok({ end: "2026-12-30" }), 90, T).label, "인증 만료");
  assert.equal(certState(ok({ end: T }), 90, T).label, "인증 오늘 끝남");
  assert.equal(certState(ok({ end: "2027-03-31" }), 90, T).label, "인증 90일 남음");
  assert.equal(certState(ok({ end: "2027-04-01" }), 90, T).label, "인증 확인됨");
});
test("종료일이 없거나 직접 적은 인증은 확인됨으로 보이지 않는다", () => {
  assert.equal(certState(ok({ end: "" }), 90, T).label, "종료일 확인 필요");
  assert.equal(certState(ok({ by: "me" }), 90, T).label, "직접 적은 인증");
  assert.equal(certState(ok({ status: "인증 포기" }), 90, T).tone, "bad");
  assert.equal(certState(null, 90, T).label, "인증 확인 전");
});
test("한국 날짜로 센다", () => { assert.equal(today(Date.parse("2026-12-31T15:30:00Z")), "2027-01-01"); assert.equal(daysLeft("2027-01-01", T), 1); });
test("날짜 읽기", () => { assert.equal(day("20270315"), "2027-03-15"); assert.equal(day("2027.3.5"), "2027-03-05"); assert.equal(day("2027-02-30"), ""); assert.equal(day("없음"), ""); assert.ok(isDay("2027-02-28")); assert.ok(!isDay("2027-02-30")); });
test("XML 읽기", () => {
  const r = readList(`<response><header><resultCode>00</resultCode></header><body><items><collection><dataEL><prodProd>77</prodProd><prodRsid>1234</prodRsid><prodRedt>2028-03-01</prodRedt><prodPrnm><![CDATA[세제 & 비누]]></prodPrnm><prodMdel>A&amp;B</prodMdel><prodSpec>1L</prodSpec><vendVcnm>업체</vendVcnm><prodRsst>04</prodRsst></dataEL></collection></items><totalCount>1</totalCount></body></response>`);
  assert.deepEqual([r.total, r.items[0].name, r.items[0].model, r.items[0].status, r.items[0].key], [1, "세제 & 비누", "A&B, 1L", "인증 만료", "77"]);
  assert.deepEqual([r.items[0].no, r.items[0].end], ["1234", "2028-03-01"]);
  assert.equal(readList("<response><body><items/><totalCount>0</totalCount></body></response>").items.length, 0);
  assert.throws(() => readList("<OpenAPI_ServiceResponse><cmmMsgHeader><returnReasonCode>30</returnReasonCode></cmmMsgHeader></OpenAPI_ServiceResponse>"), /30/);
  assert.throws(() => readList("<html>점검 중</html>"));
});
test("파일 형식은 내용으로 본다", () => { const b = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0)); assert.equal(sniff(b("%PDF-1.7"))?.ext, "pdf"); assert.equal(sniff(b("\xff\xd8\xff\xe0"))?.ext, "jpg"); assert.equal(sniff(b("<html><script>")), null); });
