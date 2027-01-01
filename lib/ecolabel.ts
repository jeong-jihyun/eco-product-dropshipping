import { unstable_cache } from "next/cache";
import { readList, type Label } from "./ecolabel-read";
const URL_ = "https://apis.data.go.kr/B552518/EnvironmentSignalRecognitionInformationInquiryService/getServiceList";
/* 한도: 개발계정 하루 100번. 그래서 같은 조회는 하루 동안 다시 쓴다. */
export const labelReady = () => !!process.env.DATA_GO_KR_KEY;
/** 한글이 있으면 제품 이름(2), 아니면 인증번호(5)로 찾는다. */
const kind = (q: string) => /[가-힣]/.test(q) ? "2" : "5";
async function ask(q: string, gubn = kind(q), rows = 30) {
  const k = process.env.DATA_GO_KR_KEY!.trim(), key = k.includes("%") ? k : encodeURIComponent(k);
  const r = await fetch(`${URL_}?serviceKey=${key}&pageNo=1&numOfRows=${rows}&prod_gubn=${gubn}&prodValue=${encodeURIComponent(q)}`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const text = (await r.text()).split(k).join("***").split(key).join("***").split(decodeURIComponent(key)).join("***");
  return { ok: r.ok, status: r.status, text };
}
/** 연결 점검. 공식 문서의 예시값을 먼저 보내고, 되면 한글 이름도 본다. 못 읽으면 응답 앞부분(공개 자료, 키는 가림)을 로그에 남긴다. */
export const checkLabel = unstable_cache(async (): Promise<string> => {
  if (!labelReady()) return "no-key";
  const seen: string[] = [];
  for (const [q, gubn, rows] of [["61334", "1", 10], ["세제", "2", 10]] as const) {
    try {
      const r = await ask(q, gubn, rows), head = r.text.slice(0, 900);
      try { const { items } = readList(r.text); seen.push(items.length ? items[0].no && items[0].end ? "ok" : "fields" : "empty"); if (seen.at(-1) !== "ok") console.warn("checkLabel", gubn, seen.at(-1), r.status, head); }
      catch (e) { seen.push("error"); console.error("checkLabel", gubn, e instanceof Error ? e.message.slice(0, 100) : "", r.status, head); }
    } catch (e) { seen.push("down"); console.error("checkLabel", gubn, e instanceof Error ? e.message.slice(0, 100) : ""); }
  }
  return seen.join(",");
}, ["ecolabel-check-3"], { revalidate: 3600 });
export const lookLabel = unstable_cache(async (q: string): Promise<{ items: Label[]; total: number }> => {
  const r = await ask(q), xml = r.text;
  if (!r.ok) throw new Error(`환경표지 조회 HTTP ${r.status}`);
  const { items, total, names } = readList(xml);
  /* 종료일이나 번호 칸을 못 찾으면 칸 이름만 남긴다. 값과 키는 남기지 않는다. */
  if (items.length && (!items[0].end || !items[0].no)) console.warn("ecolabel 칸 이름", names.join(","));
  return { items, total };
}, ["ecolabel-2"], { revalidate: 86400 });
