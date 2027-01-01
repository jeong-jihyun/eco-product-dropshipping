import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/session";
export const metadata: Metadata = { title: "사용법" };
type Step = { id: string; name: string; why: string; go?: [string, string]; do: string[]; end: string; pic?: [string, number, number]; tip?: string };
/** 사진은 scripts/manual.py로 만든다. 화면을 고치면 글과 사진을 함께 고친다. */
const STEPS: Step[] = [
  { id: "login", name: "로그인하기", why: "담은 상품과 가격이 내 계정에 저장돼요.", go: ["/login", "로그인 열기"], do: ["카카오, 네이버, 구글 중 쓰던 것을 눌러요.", "처음이면 자동으로 가입돼요. 비밀번호를 새로 만들지 않아요."], end: "오른쪽 위에 '내 정보'가 보이면 된 거예요.", pic: ["login", 780, 1080] },
  { id: "pick", name: "팔 상품 담기", why: "도매매에 있는 실제 상품에서 골라요. 물건을 미리 사지 않아요.", go: ["/find", "찾기 열기"], do: ["상품 이름을 적고 찾기를 눌러요. 분류 그림을 눌러도 돼요.", "마음에 드는 상품의 초록색 + 를 눌러요."], end: "상품 화면이 열리고 공급가와 배송비가 채워져 있어요.", pic: ["pick", 780, 1840], tip: "'사업자만 구매'라고 적힌 상품은 도매매에서 사업자 회원만 주문할 수 있어요." },
  { id: "price", name: "가격 정하기", why: "공급가, 배송비, 수수료를 빼고도 남는지 미리 봐요.", go: ["/goods", "내 상품 열기"], do: ["판매가를 적어요. 적는 대로 이익이 다시 계산돼요.", "수수료는 내가 쓰는 판매처의 비율로 고쳐요.", "가격 저장을 눌러요."], end: "이익률이 초록색이면 기준을 넘은 거예요. 빨간색이면 판매가를 올려 보세요.", pic: ["price", 780, 1658] },
  { id: "cert", name: "인증 정하기", why: "인증이 없는데 있는 것처럼 적으면 안 되기 때문이에요.", go: ["/goods", "내 상품 열기"], do: ["인증서가 있으면 '인증서 보고 직접 적기'를 눌러 번호와 종료일을 적어요.", "인증서가 없는 상품이면 '인증 없이 팔기'를 눌러요.", "인증서 파일이 있으면 아래에서 올려 보관해요."], end: "칸 오른쪽 위 표시가 '인증 없는 상품'이나 '직접 적은 인증'으로 바뀌어요.", pic: ["cert", 780, 1145], tip: "인증이 있는지 모르겠으면 공급사에 물어보세요. 번호로 자동 조회하는 기능은 기관 서버 문제로 안 될 수 있어요." },
  { id: "text", name: "판매 글 점검하기", why: "'친환경', '천연' 같은 말은 근거 자료가 있어야 해요. 그런 말을 찾아 드려요.", go: ["/goods", "내 상품 열기"], do: ["판매처에 올릴 제목과 설명을 적어요.", "문구 점검을 눌러요.", "찾은 말이 있으면 근거 자료 이름을 적거나, '이 문장 지우기'를 눌러요."], end: "'점검 끝남'이 나오면 된 거예요.", pic: ["text", 780, 1969], tip: "정해 둔 말만 찾아요. 법에 맞는지 대신 판정해 주지는 않아요." },
  { id: "approve", name: "판매 승인하기", why: "빠뜨린 것 없이 확인했다는 표시예요. 누른 시각이 기록으로 남아요.", go: ["/goods", "내 상품 열기"], do: ["인증, 문구, 가격이 모두 '확인'인지 봐요. '남음'이 있으면 그 줄을 눌러 먼저 끝내요.", "'확인했고, 판매를 승인해요'를 눌러요."], end: "'판매 승인됨'이 나와요. 아직 팔리는 것은 아니에요.", pic: ["approve", 780, 919] },
  { id: "upload", name: "판매처에 올리기", why: "초록선반에서는 물건이 팔리지 않아요. 손님이 사는 곳에 직접 올려야 해요.", do: ["스마트스토어 같은 판매처의 상품 등록 화면을 열어요.", "점검을 마친 글을 복사해 붙여 넣어요.", "초록선반에서 정한 판매가를 똑같이 적어요.", "사진을 올려요. 상품 화면의 '상세 사진 쓰기'가 '허용 안 함'이면 직접 찍은 사진을 써요."], end: "판매처에서 내 상품이 보이면 된 거예요.", tip: "판매처 가입과 사업자 등록은 판매처 안내를 따라 따로 하셔야 해요." },
  { id: "order", name: "주문이 들어오면", why: "손님 주문을 공급사에 전하면 공급사가 손님에게 바로 보내요.", go: ["/goods", "내 상품 열기"], do: ["판매처에서 주문한 손님의 이름, 주소, 전화번호를 확인해요.", "상품 화면의 '도매매에서 보기'를 눌러 도매매로 가요.", "도매매에서 받는 사람을 손님으로 적어 주문해요.", "도매매에 송장번호가 나오면 판매처에 적어요."], end: "손님이 물건을 받으면 한 건이 끝나요.", tip: "주문 엑셀로 발주서를 만드는 기능과 손익 모아 보기는 아직 준비 중이에요." },
  { id: "keep", name: "가끔 확인하기", why: "공급가나 인증이 바뀌면 손해를 보거나 잘못 팔 수 있어요.", go: ["/", "홈 열기"], do: ["홈에 '확인할 인증'이 있으면 눌러서 새 인증서를 받아요.", "홈에 '다시 확인'이 있으면 바뀐 내용을 보고 다시 승인해요.", "글이나 가격을 고쳤으면 판매처도 똑같이 고쳐요."], end: "홈에 확인할 것이 없으면 할 일이 끝난 거예요.", pic: ["keep", 780, 682] },
];
const WORDS = [["공급사", "물건을 가지고 있고 손님에게 보내 주는 곳"], ["도매매", "공급사들이 물건을 올려 두는 도매 사이트"], ["판매처", "손님이 물건을 사는 곳. 스마트스토어 등"], ["공급가", "내가 공급사에 내는 물건값"], ["이익률", "판매가에서 내게 남는 돈의 비율"], ["발주", "손님 주문을 공급사에 전해 보내 달라고 하는 일"], ["송장번호", "택배가 어디 있는지 찾는 번호"]];
const ASK = [["승인 버튼이 흐려서 안 눌려요", "아직 확인하지 않은 것이 있어요. 판매 승인 칸에서 '남음'이라고 적힌 줄을 눌러 먼저 끝내 주세요."], ["승인했는데 왜 안 팔리나요?", "승인은 내가 확인했다는 표시예요. 판매처에 직접 올려야 손님이 살 수 있어요."], ["승인이 저절로 풀렸어요", "글, 가격, 인증 중 하나를 바꾸면 풀려요. 바뀐 내용을 보고 다시 승인하면 돼요."], ["상품을 잘못 담았어요", "상품 화면 맨 아래 '이 상품 빼기'를 누르세요. 저장한 글과 인증서도 함께 지워져요."]];
export default async function Guide() {
  const u = await currentUser().catch(() => null);
  return (
    <div className="guide"><div className="stack"><h1>사용법</h1><p>초록선반은 물건을 미리 사 두지 않고 파는 분의 일을 정리하는 곳이에요. 손님이 사면 공급사가 손님에게 바로 보내요. 아래 순서대로 하시면 돼요.</p></div>
      <nav className="toc" aria-label="사용법 차례"><ol>{STEPS.map((s, i) => <li key={s.id}><a href={`#${s.id}`}><span className="no">{i + 1}</span>{s.name}</a></li>)}</ol></nav>
      {STEPS.map((s, i) => <section key={s.id} id={s.id} className="card how"><div className="stack"><h2><span className="no">{i + 1}</span>{s.name}</h2><p>{s.why}</p>
        <ol className="do">{s.do.map((t) => <li key={t}>{t}</li>)}</ol><p className="note"><b>이렇게 되면 끝</b><br />{s.end}</p>{s.tip && <p className="mute">{s.tip}</p>}
        {s.go && !(s.id === "login" && u) && <Link href={s.go[0]} className="btn sm" style={{ justifySelf: "start" }}>{s.go[1]}</Link>}</div>
        {s.pic && <img src={`/guide/${s.pic[0]}.webp`} width={s.pic[1]} height={s.pic[2]} loading="lazy" alt={`${s.name} 화면. 누를 곳에 번호가 붙어 있어요.`} />}</section>)}
      <section className="card stack" id="ask"><h2>자주 묻는 것</h2><dl className="words">{ASK.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl></section>
      <section className="card stack" id="words"><h2>낱말 풀이</h2><dl className="words">{WORDS.map(([q, a]) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl></section>
    </div>);
}
