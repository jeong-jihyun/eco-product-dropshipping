import { unstable_cache } from "next/cache";
import { readList, type Label } from "./ecolabel-read";
const URL_ = "https://apis.data.go.kr/B552518/EnvironmentSignalRecognitionInformationInquiryService/getServiceList";
/* 한도: 개발계정 하루 100번. 그래서 같은 조회는 하루 동안 다시 쓴다. */
export const labelReady = () => !!process.env.DATA_GO_KR_KEY;
/** 한글이 있으면 제품 이름(2), 아니면 인증번호(5)로 찾는다. */
const kind = (q: string) => /[가-힣]/.test(q) ? "2" : "5";
async function ask(q: string) {
  const k = process.env.DATA_GO_KR_KEY!.trim(), key = k.includes("%") ? k : encodeURIComponent(k);
  const r = await fetch(`${URL_}?serviceKey=${key}&pageNo=1&numOfRows=30&prod_gubn=${kind(q)}&prodValue=${encodeURIComponent(q)}`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const text = (await r.text()).split(k).join("***").split(key).join("***").split(decodeURIComponent(key)).join("***");
  return { ok: r.ok, status: r.status, text };
}
/** 연결 점검: 정해진 낱말 하나로 조회한다. 제대로 못 읽으면 응답 앞부분(공개 자료, 키는 가림)을 로그에 남긴다. */
export const checkLabel = unstable_cache(async (): Promise<string> => {
  if (!labelReady()) return "no-key";
  let head = "";
  try {
    const r = await ask("세제"); head = `${r.status} ${r.text.slice(0, 1500)}`;
    if (!r.ok) throw new Error("HTTP");
    const { items } = readList(r.text);
    if (items.length && items[0].no && items[0].end) return "ok";
    console.warn("checkLabel 확인 필요", head); return items.length ? "fields" : "empty";
  } catch (e) { console.error("checkLabel", e instanceof Error ? e.message.slice(0, 100) : "", head); return "error"; }
}, ["ecolabel-check-2"], { revalidate: 6 * 3600 });
export const lookLabel = unstable_cache(async (q: string): Promise<{ items: Label[]; total: number }> => {
  const r = await ask(q), xml = r.text;
  if (!r.ok) throw new Error(`환경표지 조회 HTTP ${r.status}`);
  const { items, total, names } = readList(xml);
  /* 종료일이나 번호 칸을 못 찾으면 칸 이름만 남긴다. 값과 키는 남기지 않는다. */
  if (items.length && (!items[0].end || !items[0].no)) console.warn("ecolabel 칸 이름", names.join(","));
  return { items, total };
}, ["ecolabel-2"], { revalidate: 86400 });
