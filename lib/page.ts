import { clean, sentences } from "./claim.ts";
/** 판매 글의 모양. 편집기가 보낸 내용은 그대로 믿지 않고, 정해 둔 것만 골라 다시 만든다. */
export type Mark = { type: "bold" | "italic" | "underline" } | { type: "textStyle"; attrs: { color: string } };
export type Node = { type: string; attrs?: Record<string, string | number>; content?: Node[]; text?: string; marks?: Mark[] };
export type Shot = { src: string; w: number; t: number; b: number; l: number; r: number };
export const COLORS = [["기본", ""], ["빨강", "#b3372b"], ["초록", "#218549"], ["파랑", "#1f5fbf"], ["회색", "#5f6964"]] as const;
export const MAX_DOC = 120_000, MAX_SHOTS = 80;
const SRC = /^\/api\/(?:shot\/(d\d{3,12})\/\d{1,2}|pic\/([dp]\d{1,12})\/[0-9a-f-]{36})$/;
const num = (v: unknown, max: number) => { const n = Number(v); return Number.isFinite(n) ? Math.round(Math.min(max, Math.max(0, n)) * 1e4) / 1e4 : 0; };
export function shotAttrs(a: Record<string, unknown> | undefined, id: string): Shot | null {
  const src = String(a?.src ?? ""), m = SRC.exec(src);
  if (!m || (m[1] ?? m[2]) !== id) return null;
  const s = { src, w: [50, 75, 100].includes(Number(a?.w)) ? Number(a?.w) : 100, t: num(a?.t, 0.99), b: num(a?.b, 0.99), l: num(a?.l, 0.95), r: num(a?.r, 0.95) };
  return s.t + s.b > 0.995 || s.l + s.r > 0.96 ? { ...s, t: 0, b: 0, l: 0, r: 0 } : s;
}
type Any = { type?: unknown; attrs?: Record<string, unknown>; content?: unknown; text?: unknown; marks?: unknown };
const kids = (n: Any): Any[] => Array.isArray(n?.content) ? n.content.filter((x): x is Any => !!x && typeof x === "object") : [];
function inline(n: Any): Node[] {
  return kids(n).flatMap((x): Node[] => {
    if (x.type === "hardBreak") return [{ type: "hardBreak" }];
    const text = x.type === "text" && typeof x.text === "string" ? x.text.replace(/[\u0000-\u001f]/g, " ") : "";
    if (!text) return [];
    const marks = (Array.isArray(x.marks) ? x.marks as Any[] : []).flatMap((m): Mark[] => {
      if (m?.type === "bold" || m?.type === "italic" || m?.type === "underline") return [{ type: m.type }];
      const c = m?.type === "textStyle" ? String(m.attrs?.color ?? "").toLowerCase() : "";
      return c && COLORS.some(([, v]) => v === c) ? [{ type: "textStyle", attrs: { color: c } }] : [];
    });
    return [{ type: "text", text, ...(marks.length ? { marks } : {}) }];
  });
}
const words = (n: Any): string[] => { const own = inline(n).map((x) => x.text ?? " ").join(""); return [...(own.trim() ? [own] : []), ...kids(n).flatMap((x) => x.type === "text" ? [] : words(x))]; };
function block(n: Any, id: string, deep = 0): Node[] {
  const c = inline(n), align: Record<string, string> = n.attrs?.textAlign === "center" ? { textAlign: "center" } : {}, body = c.length ? { content: c } : {};
  if (n.type === "paragraph") return [{ type: "paragraph", attrs: align, ...body }];
  if (n.type === "heading" && deep) return [{ type: "paragraph", attrs: align, ...body }];
  if (n.type === "heading") return [{ type: "heading", attrs: { ...align, level: Number(n.attrs?.level) === 3 ? 3 : 2 }, ...body }];
  if (n.type === "horizontalRule") return [{ type: "horizontalRule" }];
  if (n.type === "shot") { const a = deep ? null : shotAttrs(n.attrs, id); return a ? [{ type: "shot", attrs: a }] : []; }
  if ((n.type === "bulletList" || n.type === "orderedList")) {
    if (deep > 6) return words(n).map(p);
    const items = kids(n).filter((x) => x.type === "listItem").map((x): Node => { const b = kids(x).flatMap((y) => block(y, id, deep + 1)).filter((y) => y.type !== "horizontalRule"); return { type: "listItem", content: b[0]?.type === "paragraph" ? b : [{ type: "paragraph" }, ...b] }; });
    return items.length ? [{ type: n.type, content: items }] : [];
  }
  return [];
}
/** 읽을 수 없으면 null. id는 이 글이 붙은 상품이며 다른 상품의 사진은 뺀다. */
export function readDoc(raw: unknown, id: string): Node | null {
  if (typeof raw !== "string" || raw.length > MAX_DOC) return null;
  let j: Any; try { j = JSON.parse(raw); } catch { return null; }
  if (j?.type !== "doc") return null;
  let shots = 0;
  const content = kids(j).flatMap((x) => block(x, id)).filter((x) => x.type !== "shot" || ++shots <= MAX_SHOTS);
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}
const flat = (n: Node) => (n.content ?? []).map((x) => x.type === "hardBreak" ? "\n" : x.text ?? "").join("");
const textBlock = (n: Node) => n.type === "paragraph" || n.type === "heading";
const lines = (n: Node): string[] => textBlock(n) ? [flat(n)] : (n.content ?? []).flatMap(lines);
export const docText = (d: Node) => clean(lines(d).filter((x) => x.trim()).join("\n"));
const p = (text: string): Node => ({ type: "paragraph", ...(text ? { content: [{ type: "text", text }] } : {}) });
export const textDoc = (text: string): Node => ({ type: "doc", content: text.split("\n").map((x) => p(x.trim())) });
export const pics = (d: Node): string[] => (d.content ?? []).flatMap((n) => n.type === "shot" ? [String(n.attrs?.src)] : []).filter((s) => s.startsWith("/api/pic/")).map((s) => s.split("/").pop()!);
/** 글에서 한 문장만 뺀다. 그 문장만 있던 줄은 줄째 지운다. */
export function cutDoc(d: Node, sentence: string): Node {
  const go = (n: Node): Node[] => {
    if (!textBlock(n)) { if (!n.content) return [n]; const c = n.content.flatMap(go); return c.length || n.type === "doc" ? [{ ...n, content: c }] : []; }
    const t = flat(n), cuts = sentences(t).filter((x) => x.s === sentence);
    if (!cuts.length) return [n];
    let at = 0;
    const content = (n.content ?? []).flatMap((x): Node[] => {
      const len = x.type === "hardBreak" ? 1 : x.text!.length, from = at; at += len;
      if (x.type === "hardBreak") return [x];
      const text = [...Array(len).keys()].filter((i) => !cuts.some((c) => from + i >= c.from && from + i < c.to)).map((i) => x.text![i]).join("");
      return text ? [{ ...x, text }] : [];
    });
    const first = content.find((x) => x.text); if (first && content[0] === first) first.text = first.text!.trimStart();
    return content.some((x) => x.text?.trim()) ? [{ ...n, content: content.filter((x) => x.type !== "text" || x.text) }] : [];
  };
  return go(d)[0];
}
type Source = { facts: { k: string; v: string }[]; text: string; photos: string[] };
/** 공급사의 제품 정보로 만든 첫 글. 공급사가 허용하지 않았으면 설명과 사진은 넣지 않는다. 없는 내용은 지어내지 않는다. */
export function draftDoc(id: string, name: string, i: Source | null | undefined, allowed: boolean): Node {
  const shots = i && allowed ? i.photos.flatMap((u, n): Node[] => /notice|delivery|baesong|gongji/i.test(u.split("/").pop() ?? "") ? [] : [{ type: "shot", attrs: { src: `/api/shot/${id}/${n}`, w: 100, t: 0, b: 0, l: 0, r: 0 } }]) : [];
  return { type: "doc", content: [{ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: name }] }, ...(i && allowed && i.text ? i.text.split("\n").map(p) : []), ...shots, ...(i?.facts ?? []).map((f) => p(`${f.k}: ${f.v}`))] };
}
