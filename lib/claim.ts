/** 판매 글에서 환경 관련 표현을 찾는다. 유형은 환경성 표시·광고 가이드라인(공정위·기후부, 2026-11-30)의 13개를 따른다.
 *  찾아서 확인을 돕는 것이지 적법한지를 판정하지 않는다. */
export type Proof = { word: string; sentence: string; doc: string };
export type Claim = { text: string; /** 편집기 내용(JSON). 없으면 글만 있던 때의 기록이다. */ doc?: string; proofs: Proof[]; checkedAt: string };
export type Hit = { word: string; sentence: string; kind: string; why: string; need: string; at: number; doc?: string };
type Rule = { kind: string; re: RegExp; why: string; need: string };
/** 위에 있는 규칙이 먼저 찾는다. 겹치는 낱말은 한 번만 센다. */
export const RULES: Rule[] = [
  { kind: "인증 마크", re: /환경\s*표지|환경\s*마크|(?:친환경|유기농|비건|저탄소|녹색)\s*인증|FSC|GOTS|GRS|OEKO-?TEX|오코\s*텍스|에코서트|ECOCERT|EWG/gi, why: "어느 기관이 무엇을 인증했는지 함께 밝혀야 합니다. 내 상품이 인증 대상인지도 보십시오.", need: "인증서 번호, 인증 대상 제품" },
  { kind: "회사 홍보", re: /친환경\s*(?:기업|회사|브랜드|경영)|ESG/gi, why: "회사가 하는 일과 이 제품의 특징은 다릅니다. 제품이 좋다는 뜻으로 읽히지 않도록 나누어 적으십시오.", need: "회사 활동을 보여 주는 자료" },
  { kind: "탄소", re: /탄소\s*(?:중립|배출|발자국|저감|감축|제로)|저탄소|넷\s*제로|온실가스/gi, why: "무엇과 비교해 어느 과정에서 얼마나 줄였는지 적어야 합니다.", need: "탄소 배출량 계산 자료, 비교 기준" },
  { kind: "분해", re: /생분해(?:성)?|(?:100%\s*|완전\s*|자연\s*)분해|퇴비화|자연으로\s*돌아/gi, why: "어떤 조건에서 얼마 만에 분해되는지 적어야 합니다.", need: "생분해 시험성적서" },
  { kind: "재활용", re: /재활용|리사이클|업사이클|재생\s*(?:원료|소재|플라스틱|용지|종이|섬유|페트|PET)/gi, why: "제품인지 포장인지, 어느 부분에 몇 %를 썼는지 적어야 합니다.", need: "재생 원료 비율을 보여 주는 자료" },
  { kind: "없음 표현", re: /(?:BPA|비스페놀|파라벤|플라스틱|형광|화학|유해|독성|방부제|계면활성제|실리콘|알코올|글루텐)[가-힣]{0,4}\s*(?:프리|free|제로|zero)|무(?:형광|방부제|파라벤|색소|향료|농약|플라스틱|염소|첨가|함유|화학)|[미불]검출|(?:넣지|첨가하지|함유하지|함유되지|들어\s*있지)\s*않|유해\s*(?:물질|성분)[이은]?\s*없/gi, why: "어떤 물질이 없는지 이름을 적고 시험 결과로 보여 주어야 합니다.", need: "그 물질의 시험성적서" },
  { kind: "넓은 표현", re: /(?:100%\s*)?친환경(?:적|성)?|에코(?!백|\s*가방)|(?<![가-힣])그린\s*(?:제품|상품|소재|라이프|에디션)|녹색\s*(?:제품|상품)|지속\s*가능|무독성|무공해|무해|자연\s*친화|제로\s*웨이스트|(?:환경|지구)[을를]?\s*(?:생각|보호|지키|지켜|살리|위한|위해)|\beco\b|\bgreen\b/gi, why: "제품 전체가 환경에 좋다는 뜻으로 읽힙니다. 무엇이 어떻게 나아졌는지 구체적으로 적어야 합니다.", need: "시험성적서나 인증서, 나아진 부분과 범위" },
  { kind: "원료", re: /(?:100%\s*)?천연|유기농|오가닉|organic|식물성|자연\s*유래|비건|vegan/gi, why: "어떤 원료가 얼마나 들어갔는지 적어야 합니다.", need: "원료 이름과 비율을 보여 주는 자료" },
  { kind: "오존층", re: /오존층|프레온|CFC/gi, why: "지금은 법으로 못 쓰는 물질이라 장점처럼 적으면 오해를 줄 수 있습니다.", need: "해당 물질과 제품의 관계를 보여 주는 자료" },
  { kind: "에너지", re: /에너지\s*(?:절감|절약|효율)|절전|절수|전기(?:료|세|요금)?[를을]?\s*(?:절약|절감|아[끼껴])|물[을]?\s*(?:절약|아[끼껴])/gi, why: "무엇과 비교해 얼마나 아끼는지 적어야 합니다.", need: "비교 시험 결과, 시험 조건" },
  { kind: "줄임 표현", re: /(?:쓰레기|포장재?|플라스틱|폐기물)(?:\s*(?:사용|배출))?(?:량)?[를을이가]?\s*(?:줄[이인일여었]|줄어|감소|절감|최소화)/gi, why: "전보다 얼마나 줄었는지 기준을 적어야 합니다.", need: "줄이기 전과 후의 무게나 양" },
  { kind: "비교", re: /(?:타사|경쟁사|기존|일반|다른)\s*[가-힣]{0,8}\s*(?:보다|대비)/gi, why: "같은 종류의 제품을 같은 조건으로 비교한 결과가 있어야 합니다.", need: "비교 대상과 조건이 적힌 시험 결과" },
  { kind: "추천·인용", re: /전문가[가도들의]{0,2}\s*(?:추천|인정|선택)|연구\s*결과|논문/gi, why: "누가 언제 말했는지 밝히고 내용을 바꾸지 않아야 합니다.", need: "원문과 출처" },
];
export const MAX_TEXT = 3000;
export const clean = (s: string) => s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim();
/** 줄바꿈과 문장부호에서 나눈다. 3.5 같은 숫자의 점에서는 나누지 않는다. */
export function sentences(text: string): { s: string; from: number; to: number }[] {
  return [...text.matchAll(/[^\n]+?(?:[.!?]+(?=\s|$)|(?=\n|$))/g)].map((m) => { const lead = m[0].length - m[0].trimStart().length; return { s: m[0].trim(), from: m.index + lead, to: m.index + m[0].length }; }).filter((x) => x.s);
}
export function check(text: string, proofs: Proof[] = []): Hit[] {
  const out: Hit[] = [];
  for (const { s, from } of sentences(text)) {
    const used: [number, number][] = [], found: Hit[] = [];
    for (const r of RULES) for (const m of s.matchAll(r.re)) {
      const a = m.index, b = a + m[0].length;
      if (used.some(([x, y]) => a < y && b > x)) continue;
      used.push([a, b]);
      if (found.some((h) => h.word === m[0]) || out.some((h) => h.word === m[0] && h.sentence === s)) continue;
      found.push({ word: m[0], sentence: s, kind: r.kind, why: r.why, need: r.need, at: from + a, doc: proofs.find((p) => p.word === m[0] && p.sentence === s)?.doc });
    }
    out.push(...found.sort((a, b) => a.at - b.at));
  }
  return out;
}
/** 근거는 문장에 붙는다. 문장이 바뀌면 그 근거는 버린다. */
export const keep = (text: string, proofs: Proof[]): Proof[] => check(text, proofs).flatMap((h) => h.doc ? [{ word: h.word, sentence: h.sentence, doc: h.doc }] : []);
export const cut = (text: string, sentence: string) => { let t = text; for (const x of sentences(text).filter((x) => x.s === sentence).reverse()) { const line = (x.from === 0 || t[x.from - 1] === "\n") && t[x.to] === "\n"; t = t.slice(0, x.from) + t.slice(x.to + (line ? 1 : 0)); } return clean(t.replace(/[ \t]{2,}/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n")); };
/** 기록에 남길 수정 전후 문장 */
export function diff(before: string, after: string) {
  const a = sentences(before).map((x) => x.s), b = sentences(after).map((x) => x.s), few = (l: string[]) => l.slice(0, 5).map((s) => s.slice(0, 200));
  return { out: few(a.filter((s) => !b.includes(s))), in: few(b.filter((s) => !a.includes(s))) };
}
