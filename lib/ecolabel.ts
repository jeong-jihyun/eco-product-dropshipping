import { unstable_cache } from "next/cache";
import { readList, type Label } from "./ecolabel-read";
const URL_ = "https://apis.data.go.kr/B552518/EnvironmentSignalRecognitionInformationInquiryService";
export const labelReady = () => !!process.env.DATA_GO_KR_KEY;
/** 한글이 있으면 제품 이름(2), 아니면 인증번호(5)로 찾는다. */
const kind = (q: string) => /[가-힣]/.test(q) ? "2" : "5";
export const lookLabel = unstable_cache(async (q: string): Promise<{ items: Label[]; total: number }> => {
  const k = process.env.DATA_GO_KR_KEY!.trim(), key = k.includes("%") ? k : encodeURIComponent(k);
  const r = await fetch(`${URL_}?serviceKey=${key}&pageNo=1&numOfRows=30&prod_gubn=${kind(q)}&prodValue=${encodeURIComponent(q)}`, { cache: "no-store", signal: AbortSignal.timeout(12000) });
  const xml = await r.text();
  if (!r.ok) throw new Error(`환경표지 조회 HTTP ${r.status}`);
  const { items, total, names } = readList(xml);
  /* 종료일이나 번호 칸을 못 찾으면 칸 이름만 남긴다. 값과 키는 남기지 않는다. */
  if (items.length && (!items[0].end || !items[0].no)) console.warn("ecolabel 칸 이름", names.join(","));
  return { items, total };
}, ["ecolabel-1"], { revalidate: 3600 });
