import { calc, FIELDS, type Price } from "./calc.ts";
import { certState, today, type Cert } from "./cert.ts";
import { check, type Claim } from "./claim.ts";
/** 판매 승인. 세 가지(인증·문구·가격)를 모두 확인해야 승인할 수 있다. */
export type Log = { at: string; by: string; act: "승인" | "멈춤" | "승인 풀림" | "문구 수정" | "판매처 등록"; note?: string; out?: string[]; in?: string[] };
export type Approval = { at: string; by: string };
export type Sellable = Price & { minResale?: number; cert?: Cert | null; claim?: Claim | null; approval?: Approval | null; recheck?: boolean; priced?: boolean; listedAt?: string | null };
export type Point = { name: "인증" | "문구" | "가격"; ok: boolean; say: string; to: string };
export function points(p: Sellable, min: number, t = today()): Point[] {
  const c = p.cert, s = certState(c, 0, t), certOk = !!c && (c.mode === "none" || (c.mode === "ok" && s.tone !== "bad" && !!c.end));
  const open = p.claim ? check(p.claim.text, p.claim.proofs).filter((h) => !h.doc).length : 0, m = calc(p, min), floor = p.minResale ?? 0;
  return [
    { name: "인증", ok: certOk, to: "#cert", say: certOk ? (c!.mode === "none" ? "인증 없이 파는 상품" : s.label) : c ? s.label : "인증번호를 넣거나 '인증 없이 팔기'를 골라 주십시오" },
    { name: "문구", ok: !!p.claim?.text && !open, to: "#claim", say: !p.claim?.text ? "판매처에 올릴 글을 점검해 주십시오" : open ? `근거가 필요한 표현 ${open}곳` : "점검 끝남" },
    { name: "가격", ok: m.ok && p.price >= floor && p.priced !== false, to: "#price", say: p.priced === false ? "판매가를 확인하고 저장해 주십시오" : p.price < floor ? "공급사가 정한 최저 판매가보다 낮습니다" : `이익률 ${m.rate.toFixed(1)}%${m.ok ? "" : `, 기준 ${min}%보다 낮습니다`}` },
  ];
}
export function saleState(p: Sellable, min: number, t = today()): { label: string; tone: "" | "warn" | "bad" | "plain"; step: "on" | "again" | "ready" | "todo"; lacks: Point[] } {
  const lacks = points(p, min, t).filter((x) => !x.ok);
  if (p.approval) return lacks.length ? { label: "다시 확인", tone: "bad", step: "again", lacks } : { label: p.listedAt ? "판매처 등록됨" : "판매 승인됨", tone: "", step: "on", lacks };
  if (p.recheck) return { label: "다시 확인", tone: "bad", step: "again", lacks };
  return lacks.length ? { label: `${lacks.map((x) => x.name).join("·")} 확인 전`, tone: "warn", step: "todo", lacks } : { label: "승인 대기", tone: "warn", step: "ready", lacks };
}
/** 승인한 내용. 저장소가 칸 순서를 바꿔 돌려줘도 같은 값이 되게 차례를 정해 둔다. 확인한 날만 바뀐 것은 같은 내용이다. */
export const content = (p: Sellable) => JSON.stringify([FIELDS.map((f) => p[f.key]), p.cert ? [p.cert.mode, p.cert.by, p.cert.no, p.cert.key, p.cert.name, p.cert.model, p.cert.company, p.cert.start, p.cert.end, p.cert.status].map((x) => x ?? "") : null, p.claim ? [p.claim.text, p.claim.doc ?? "", p.claim.proofs.map((x) => [x.word, x.sentence, x.doc])] : null]);
