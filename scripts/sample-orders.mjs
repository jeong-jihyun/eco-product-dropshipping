/** 시험용 주문 파일과 도매꾹 양식. 이름과 주소는 모두 지어낸 것이다: node scripts/sample-orders.mjs 폴더 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import * as X from "@e965/xlsx";
const crypt = createRequire(import.meta.url)("officecrypto-tool"), dir = process.argv[2] ?? ".";
const book = (rows, name) => { const w = X.utils.book_new(); X.utils.book_append_sheet(w, X.utils.aoa_to_sheet(rows), name); return X.write(w, { type: "buffer", bookType: "xlsx" }); };
const H = ["상품주문번호", "주문번호", "주문상태", "클레임상태", "구매자명", "수취인명", "상품명", "옵션정보", "수량", "최종 상품별 총 주문금액", "판매자 상품코드", "수취인연락처1", "수취인연락처2", "통합배송지", "우편번호", "배송메세지"];
const P = { 김하늘: ["010-0000-1111", "예시시 예시구 나무로 1, 101호"], 박도윤: ["010-0000-2222", "예시시 예시구 바다로 2"], 이서아: ["010-0000-3333", "예시시 예시구 구름로 3"] };
const L = (n, no, who, title, option, qty, pay, code, claim = "") => [`EX-${no}-${n}`, `EX-${no}`, "발주확인", claim, who, who, title, option, qty, pay, code, P[who][0], "", P[who][1], "00000", "문 앞에 놓아 주십시오"];
writeFileSync(join(dir, "예시 주문 파일.xlsx"), crypt.encrypt(book([["안내: 시험용 파일이며 이름과 주소는 모두 예시입니다"], H, L(1, 1001, "김하늘", "주방 삼베 수세미 3개입", "", 2, 15800, "66203788"), L(2, 1001, "김하늘", "자연 그대로 설거지 세트", "색상: 아이보리", 1, 9900, ""), L(3, 1002, "박도윤", "자연 그대로 설거지 세트", "색상: 아이보리", 1, 9900, ""), L(4, 1003, "이서아", "주방 삼베 수세미 3개입", "", 1, 7900, "66203788", "취소요청")], "발주발송관리"), { password: "1234" }));
writeFileSync(join(dir, "예시 도매꾹 양식.xlsx"), book([["시험용 양식입니다. 실제로 발주할 때는 도매꾹에서 받은 양식을 등록하십시오"], ["상품번호", "옵션", "수량", "수령자명", "휴대폰번호", "우편번호", "주소", "배송요청사항"], ["예시", "", 1, "홍길동", "", "", "", ""]], "주문"));
