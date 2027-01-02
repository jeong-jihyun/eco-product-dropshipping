import type { Metadata } from "next";
export const metadata: Metadata = { title: "개인정보 안내" };
const ROWS = [["저장하는 것", "로그인한 서비스 이름, 별명, 알아볼 수 없게 바꾼 회원 번호, 가게 이름과 기준, 담은 상품과 가격, 판매 글과 근거, 승인 기록, 인증 기록, 직접 올린 인증서 파일과 상품 사진"], ["저장하지 않는 것", "비밀번호, 이메일, 전화번호, 카드·계좌 번호"], ["쓰는 곳", "로그인한 사람에게 본인의 상품과 가게 정보를 보여 주는 데에만 사용합니다."], ["보관 기간", "탈퇴할 때까지입니다. 내 정보에서 탈퇴하면 바로 지웁니다. 로그인은 90일 뒤에 끝납니다."], ["보관 장소", "글자 정보는 Google Firebase에, 인증서와 상품 사진은 본인만 열 수 있는 Vercel 보관함에 저장합니다. 화면은 Vercel에서 보여 줍니다. 상품 대표 사진은 도매매에서 바로 불러옵니다."]];
export default function Privacy() { return <div className="stack" style={{ maxWidth: 680 }}><h1>개인정보 처리 안내</h1>{ROWS.map(([t, d]) => <section key={t} className="card tight"><h2>{t}</h2><p>{d}</p></section>)}</div>; }
