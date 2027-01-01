/** 환경표지 API(XML) 응답 읽기. 칸 이름이 바뀌어도 버티도록 후보 이름을 차례로 찾는다. */
export type Label = { key: string; no: string; name: string; model: string; company: string; start: string; end: string; status: string };
const STATUS: Record<string, string> = { "01": "인증", "02": "재약정 중", "03": "인증 포기", "04": "인증 만료", "05": "사용 안 함" };
const plain = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").trim();
export function fields(xml: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of xml.matchAll(/<([A-Za-z_][\w.-]*)>((?:<!\[CDATA\[[\s\S]*?\]\]>|[^<])*)<\/\1>/g)) out[m[1].toLowerCase().replace(/_/g, "")] = plain(m[2]);
  return out;
}
/** 20270315, 2027-03-15, 2027.3.15 → 2027-03-15. 읽을 수 없으면 빈칸 */
export function day(s = "") {
  const m = s.trim().match(/^(\d{4})\D?(\d{1,2})\D?(\d{1,2})(?!\d)/);
  if (!m) return "";
  const d = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`, t = new Date(d + "T00:00:00Z");
  return !Number.isNaN(+t) && t.toISOString().slice(0, 10) === d ? d : "";
}
const pick = (f: Record<string, string>, names: string[]) => { for (const n of names) if (f[n]) return f[n].slice(0, 200); return ""; };
/** 공식 명세(2026-04 수정본)의 이름을 쓴다. 밑줄과 대소문자는 무시한다. */
export function toLabel(f: Record<string, string>): Label {
  const no = pick(f, ["prodrsid"]), st = pick(f, ["prodrsst"]), spec = pick(f, ["prodspec"]), model = pick(f, ["prodmdel"]);
  return { no, name: pick(f, ["prodprnm"]), model: [model, spec !== model && spec !== "-" && spec].filter(Boolean).join(", "), company: pick(f, ["vendvcnm"]),
    start: day(pick(f, ["prodrsdt"])), end: day(pick(f, ["prodredt"])), status: pick(f, ["prodrsstnm"]) || (STATUS[st] ?? st), key: pick(f, ["prodprod"]) || no };
}
export function readList(xml: string): { items: Label[]; total: number; names: string[] } {
  const head = fields(xml.replace(/<(item|dataEL)>[\s\S]*?<\/\1>/g, "")), code = head.resultcode ?? head.returnreasoncode;
  if (code && !/^0+$/.test(code)) throw new Error(`환경표지 조회 오류 ${code} ${head.resultmsg ?? head.returnauthmsg ?? ""}`.trim());
  if (!/<(response|body|items|totalCount)\b/i.test(xml)) throw new Error("환경표지 응답 형식 오류");
  const rows = [...xml.matchAll(/<(item|dataEL)>([\s\S]*?)<\/\1>/g)].map((m) => fields(m[2])), items = rows.map(toLabel).filter((x) => x.name || x.model);
  return { items, total: Number(head.totalcount) || items.length, names: rows[0] ? Object.keys(rows[0]) : [] };
}
