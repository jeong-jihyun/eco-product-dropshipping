import type { Node } from "./page";
/** 판매 글을 판매처에 올릴 그림(JPG)으로 그린다. 길면 여러 장으로 나누며, 글줄 중간에서는 자르지 않는다. */
const W = 860, PAD = 40, MAX = 4000, FONT = '"Pretendard Variable",Pretendard,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
type Piece = { h: number; draw: (c: CanvasRenderingContext2D, y: number) => void };
type Run = { s: string; font: string; color: string; line: boolean; w: number };
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("photo")); i.src = src; });
function textLines(m: CanvasRenderingContext2D, n: Node, left: number, mark = ""): Piece[] {
  const size = n.type === "heading" ? n.attrs?.level === 3 ? 36 : 44 : 30, heavy = n.type === "heading", room = W - PAD - left, lh = Math.round(size * 1.55), lines: Run[][] = [[]];
  let used = 0;
  const push = (s: string, font: string, color: string, line: boolean) => { m.font = font; const w = m.measureText(s).width; const row = lines.at(-1)!, p = row.at(-1); if (p && p.font === font && p.color === color && p.line === line) { p.s += s; p.w = m.measureText(p.s).width; } else row.push({ s, font, color, line, w }); used = row.reduce((a, x) => a + x.w, 0); };
  for (const x of n.content ?? []) {
    if (x.type === "hardBreak") { lines.push([]); used = 0; continue; }
    const has = (t: string) => x.marks?.some((k) => k.type === t), font = `${has("italic") ? "italic " : ""}${heavy ? 800 : has("bold") ? 700 : 400} ${size}px ${FONT}`, c = x.marks?.find((k) => k.type === "textStyle"), color = c && "attrs" in c ? c.attrs.color : "#1B1F1D";
    for (const word of x.text!.split(/(?<=\s)/)) {
      m.font = font;
      if (used && used + m.measureText(word.trimEnd()).width > room) { lines.push([]); used = 0; }
      if (m.measureText(word.trimEnd()).width <= room) { push(word, font, color, !!has("underline")); continue; }
      for (const ch of new Intl.Segmenter("ko").segment(word)) { m.font = font; if (used + m.measureText(ch.segment).width > room) { lines.push([]); used = 0; } push(ch.segment, font, color, !!has("underline")); }
    }
  }
  return lines.map((row, i) => ({ h: lh, draw: (c, y) => {
    const total = row.reduce((a, x) => a + x.w, 0), base = y + lh * 0.72; let x = n.attrs?.textAlign === "center" ? left + (room - total) / 2 : left;
    if (mark && !i) { c.font = `400 30px ${FONT}`; c.fillStyle = "#1B1F1D"; c.fillText(mark, left - 42, base); }
    for (const r of row) { c.font = r.font; c.fillStyle = r.color; c.fillText(r.s, x, base); if (r.line) c.fillRect(x, base + 5, c.measureText(r.s.trimEnd()).width, 2); x += r.w; }
  } }));
}
const gap = (h: number): Piece => ({ h, draw: () => {} });
async function pieces(m: CanvasRenderingContext2D, n: Node, left = PAD, mark = ""): Promise<Piece[]> {
  if (n.type === "paragraph" || n.type === "heading") return [...textLines(m, n, left, mark), gap(n.type === "heading" ? 14 : 10)];
  if (n.type === "horizontalRule") return [{ h: 49, draw: (c, y) => { c.fillStyle = "#D5DDD8"; c.fillRect(PAD, y + 24, W - PAD * 2, 2); } }];
  if (n.type === "bulletList" || n.type === "orderedList") { const out: Piece[] = []; for (const [i, item] of (n.content ?? []).entries()) for (const [j, x] of (item.content ?? []).entries()) out.push(...await pieces(m, x, left + 46, j ? "" : n.type === "bulletList" ? "•" : `${i + 1}.`)); return out; }
  if (n.type === "shot") {
    const a = n.attrs as { src: string; w: number; t: number; b: number; l: number; r: number }, img = await load(a.src), sx = a.l * img.naturalWidth, sy = a.t * img.naturalHeight, sw = img.naturalWidth * (1 - a.l - a.r), sh = img.naturalHeight * (1 - a.t - a.b), w = W * a.w / 100, h = Math.max(1, Math.round(sh * w / sw)), out: Piece[] = [];
    for (let y0 = 0; y0 < h; y0 += MAX) { const part = Math.min(MAX, h - y0); out.push({ h: part, draw: (c, y) => c.drawImage(img, sx, sy + y0 / h * sh, sw, part / h * sh, (W - w) / 2, y, w, part) }); }
    return out;
  }
  return [];
}
export async function drawPages(doc: Node): Promise<Blob[]> {
  await document.fonts?.ready;
  const m = document.createElement("canvas").getContext("2d")!, all: Piece[] = [], top = doc.content ?? [];
  let end = top.length; while (end && top[end - 1].type === "paragraph" && !top[end - 1].content) end--;
  for (const [i, n] of top.slice(0, end).entries()) { const photo = n.type === "shot", was = top[i - 1]?.type === "shot"; if (!i ? !photo : photo !== was) all.push(gap(28)); all.push(...await pieces(m, n)); }
  if (top[end - 1]?.type !== "shot") all.push(gap(36));
  const pages: Piece[][] = [[]]; let h = 0;
  for (const p of all) { if (h && h + p.h > MAX) { pages.push([]); h = 0; } pages.at(-1)!.push(p); h += p.h; }
  const out: Blob[] = [];
  for (const page of pages) {
    const c = document.createElement("canvas"); c.width = W; c.height = Math.ceil(page.reduce((a, p) => a + p.h, 0)); const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    let y = 0; for (const p of page) { p.draw(x, y); y += p.h; }
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.9)); if (!b) throw new Error("canvas"); out.push(b); c.width = c.height = 0;
  }
  return out;
}
