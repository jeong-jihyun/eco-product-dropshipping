/** 상품에 붙은 환경표지 인증의 상태. 날짜는 한국 시각으로 센다. */
export type Cert = { mode: "ok" | "diff" | "none"; by?: "api" | "me"; no?: string; key?: string; name?: string; model?: string; company?: string; start?: string; end?: string; endBy?: "api" | "me"; status?: string; checkedAt?: string };
export type CertFile = { path: string; name: string; type: string; size: number };
export const today = (now = Date.now()) => new Date(now + 9 * 36e5).toISOString().slice(0, 10);
export const daysLeft = (end: string, t = today()) => Math.round((Date.parse(end) - Date.parse(t)) / 864e5);
export type State = { label: string; tone: "" | "warn" | "bad" | "plain"; /** 홈 '확인할 일'에 올릴 말 */ todo?: string };
export function certState(c: Cert | null | undefined, alertDays: number, t = today()): State {
  if (!c) return { label: "인증 확인 전", tone: "warn" };
  if (c.mode === "none") return { label: "인증 없는 상품", tone: "plain" };
  if (c.mode === "diff") return { label: "다른 제품의 인증", tone: "bad", todo: "맞는 인증번호를 공급사에 물어보십시오." };
  if (c.status && /포기|만료|취소|해지|사용 안 함/.test(c.status)) return { label: c.status, tone: "bad", todo: "인증이 유효하지 않습니다. 인증 문구를 쓰지 마십시오." };
  if (!c.end) return { label: "종료일 확인 필요", tone: "warn", todo: "인증서에 적힌 종료일을 넣어 주십시오." };
  const n = daysLeft(c.end, t);
  if (n < 0) return { label: "인증 만료", tone: "bad", todo: `${-n}일 전에 끝났습니다. 새 인증서를 받아 주십시오.` };
  if (n <= alertDays) return { label: n ? `인증 ${n}일 남음` : "인증 오늘 끝남", tone: "warn", todo: n ? `${n}일 뒤에 끝납니다. 공급사에 새 인증서를 요청하십시오.` : "오늘 끝납니다. 공급사에 새 인증서를 요청하십시오." };
  return c.by === "me" ? { label: "직접 적은 인증", tone: "plain" } : { label: "인증 확인됨", tone: "" };
}
export const isDay = (s: string) => /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s + "T00:00:00Z").toISOString().slice(0, 10) === s;
/** 파일 앞부분으로 진짜 형식을 본다. 이름이나 확장자는 믿지 않는다. */
export function sniff(b: Uint8Array): { ext: string; type: string } | null {
  const h = [...b.slice(0, 12)].map((x) => String.fromCharCode(x)).join("");
  if (h.startsWith("%PDF-")) return { ext: "pdf", type: "application/pdf" };
  if (h.startsWith("\xff\xd8\xff")) return { ext: "jpg", type: "image/jpeg" };
  if (h.startsWith("\x89PNG\r\n\x1a\n")) return { ext: "png", type: "image/png" };
  if (h.startsWith("RIFF") && h.slice(8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}
export const MAX_FILE = 4 * 1024 * 1024, MAX_TOTAL = 50 * 1024 * 1024;
