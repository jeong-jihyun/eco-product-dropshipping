import { cleanName, photo } from "./wholesale-read.ts";
/** 도매매 상품의 제품 정보와 설명. 설명은 HTML로 오므로 글자만 남긴다. */
type Raw = any; // 바깥 서비스의 응답
export type Fact = { k: string; v: string };
export type Info = { facts: Fact[]; text: string; photos: string[]; shots: number; back: number | null; memo: string; license: string };
const EMPTY = /^[-\s.]*$|^0+\s*(?:g|kg|cm|mm)?$|상세\s*(?:설명|페이지|정보|이미지)|상품\s*설명\s*참[조고]|해당\s*(?:사항)?\s*없음|^(?:없음|기타|참조|별도\s*표기)$/i;
const CONTACT = /\d{2,4}[-.)\s]\d{3,4}[-.\s]\d{4}|1[568]\d{2}[-\s]?\d{4}|https?:|www\.|@[\w-]+\.|카카오톡|카톡/i;
const SHOP = /도매꾹|도매매|도매가|사입|최저\s*판매가|판매\s*준수/;
const decode = (s: string) => s.replace(/&#x([0-9a-f]{1,6});/gi, (_, h) => point(parseInt(h, 16))).replace(/&#(\d{1,7});/g, (_, d) => point(Number(d))).replace(/&(nbsp|lt|gt|quot|apos|middot);/g, (_, k) => ({ nbsp: " ", lt: "<", gt: ">", quot: '"', apos: "'", middot: "·" })[k as string]!).replace(/&amp;/g, "&");
const point = (n: number) => n > 31 && n < 0x110000 ? String.fromCodePoint(n) : " ";
export function toText(html: unknown, max = 1500): string {
  let s = String(html ?? "").slice(0, 300_000);
  if (!/<\w/.test(s) && /&lt;\w/.test(s)) s = decode(s);
  s = s.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|head|title|iframe|noscript)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h\d|\/dd|\/dt|\/table)\b[^>]*>/gi, "\n").replace(/<\/t[dh]\s*>/gi, " ").replace(/<[^>]*>/g, "");
  const out: string[] = []; let size = 0;
  for (const raw of decode(s).split(/\r?\n/)) {
    const line = raw.replace(/[\u0000-\u001f\u200b-\u200d\ufeff]/g, " ").replace(/\s+/g, " ").trim();
    if (!/[가-힣a-z0-9]/i.test(line) || CONTACT.test(line) || SHOP.test(line) || out.includes(line)) continue;
    if ((size += line.length + 1) > max) break;
    out.push(line);
  }
  return out.join("\n");
}
export function readInfo(d: Raw): Info {
  const html = String(d?.desc?.contents?.item ?? "").slice(0, 300_000), srcs = [...html.matchAll(/<img\b[^>]*?\b(?:data-)?src\s*=\s*["']?([^"'\s>]+)/gi)].map((m) => decode(m[1]).replace(/^\/\//, "https://"));
  const facts: Fact[] = [], add = (k: unknown, v: unknown) => {
    const key = cleanName(k).slice(0, 30), val = cleanName(v);
    if (!key || EMPTY.test(val) || val.length > 120 || CONTACT.test(val) || /전화|연락|책임자|A\/?S|품질\s*보증|상담/i.test(key) || facts.length >= 12 || facts.some((f) => f.k === key || f.v === val && val.length > 3)) return;
    facts.push({ k: key, v: val });
  };
  const t = d?.detail ?? {}, duty = t.infoDuty?.item, list = Array.isArray(duty) ? duty : duty ? [duty] : [];
  add("크기", t.size); add("무게", t.weight); add("원산지", t.country); add("제조사", t.manufacturer); add("모델", t.model);
  for (const x of list) if (x?.type !== "transaction") add(x?.name, x?.desc);
  const back = Number(String(d?.return?.deliAmt ?? "").replace(/,/g, ""));
  return { facts, text: toText(html), photos: [...new Set(srcs.map(photo).filter(Boolean))].slice(0, 10), shots: srcs.length, back: Number.isInteger(back) && back > 0 ? back : null, memo: toText(d?.desc?.comment?.memo, 200).replace(/\n/g, " "), license: cleanName(d?.desc?.license?.msg) };
}
/** 판매 글 초안. 공급사가 설명 쓰기를 허용하지 않았으면 이름과 제품 정보만 넣는다. 없는 내용은 지어내지 않는다. */
export const draft = (name: string, i: Info | null | undefined, allowed: boolean) => [name, ...(i && allowed && i.text ? [i.text] : []), ...(i?.facts ?? []).map((f) => `${f.k}: ${f.v}`)].join("\n").slice(0, 3000);
