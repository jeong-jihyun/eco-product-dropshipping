"use client";
import { mergeAttributes, Node } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { createContext, useContext, useRef, useState } from "react";
export type Mode = "" | "crop" | "split";
/** 도구 막대와 사진이 같이 보는 상태: 지금 자르는 중인지, 나누는 중인지 */
export const ModeContext = createContext<{ mode: Mode; split: (at: number) => void; crop: (a: Record<string, number>) => void }>({ mode: "", split: () => {}, crop: () => {} });
type Cut = { t: number; b: number; l: number; r: number };
const SIDES = [["t", "위쪽"], ["b", "아래쪽"], ["l", "왼쪽"], ["r", "오른쪽"]] as const, MIN = 0.05;
const pair = { t: "b", b: "t", l: "r", r: "l" } as const;
const fit = (c: Cut, k: keyof Cut, v: number): Cut => ({ ...c, [k]: Math.round(Math.min(1 - MIN - c[pair[k]], Math.max(0, v)) * 1e4) / 1e4 });
/** 사진을 고르면 글 입력을 놓는다. 휴대폰 자판이 내려가고, 브라우저가 커서를 글로 옮기는 일도 막는다. */
function View({ node, selected, editor, getPos }: NodeViewProps) {
  const a = node.attrs as Cut & { src: string; w: number }, ctx = useContext(ModeContext), mode = selected ? ctx.mode : "";
  const [size, setSize] = useState<[number, number] | null>(null), [bad, setBad] = useState(false), [drag, setDrag] = useState<Cut | null>(null), box = useRef<HTMLDivElement>(null);
  const cut = drag ?? a, full = mode === "crop", w = full ? 1 : 1 - a.l - a.r, h = full ? 1 : 1 - a.t - a.b;
  const at = (e: React.PointerEvent, k: keyof Cut) => { const r = box.current!.getBoundingClientRect(), y = (e.clientY - r.top) / r.height, x = (e.clientX - r.left) / r.width; return { t: y, b: 1 - y, l: x, r: 1 - x }[k]; };
  return <NodeViewWrapper className={`shot ${selected ? "on" : ""} ${mode}`} style={{ width: full ? "100%" : `${a.w}%` }} data-drag-handle="">
    {bad ? <p className="note bad">사진을 불러오지 못했습니다. 이 사진을 지우고 다시 넣어 주십시오.</p>
      : <div ref={box} className="frame-cut" contentEditable={false} style={size ? { aspectRatio: `${size[0] * w} / ${size[1] * h}` } : { minHeight: 120 }}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (mode === "split") ctx.split((e.clientY - r.top) / r.height); else { const p = getPos(); if (!selected && typeof p === "number") editor.commands.setNodeSelection(p); } editor.view.dom.blur(); }}>
        <img src={a.src} alt="판매 글에 넣은 사진" draggable={false} onLoad={(e) => setSize([e.currentTarget.naturalWidth, e.currentTarget.naturalHeight])} onError={() => setBad(true)}
          style={{ width: `${100 / w}%`, height: size ? `${100 / h}%` : undefined, left: full ? 0 : `${-a.l / w * 100}%`, top: full ? 0 : `${-a.t / h * 100}%` }} />
        {full && <><i className="dim" style={{ inset: `0 0 auto 0`, height: `${cut.t * 100}%` }} /><i className="dim" style={{ inset: `auto 0 0 0`, height: `${cut.b * 100}%` }} /><i className="dim" style={{ top: `${cut.t * 100}%`, bottom: `${cut.b * 100}%`, left: 0, width: `${cut.l * 100}%` }} /><i className="dim" style={{ top: `${cut.t * 100}%`, bottom: `${cut.b * 100}%`, right: 0, width: `${cut.r * 100}%` }} />
          {SIDES.map(([k, name]) => <button key={k} type="button" role="slider" aria-label={`${name} 자르기`} aria-valuemin={0} aria-valuemax={95} aria-valuenow={Math.round(cut[k] * 100)} className={`grip ${k}`}
            style={k === "t" ? { top: `${cut.t * 100}%` } : k === "b" ? { bottom: `${cut.b * 100}%` } : { [k === "l" ? "left" : "right"]: `${cut[k] * 100}%`, top: `${cut.t * 100}%`, bottom: `${cut.b * 100}%` }}
            onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ t: a.t, b: a.b, l: a.l, r: a.r }); }}
            onPointerMove={(e) => { if (drag) setDrag(fit(drag, k, at(e, k))); }} onPointerCancel={() => setDrag(null)}
            onPointerUp={() => { if (drag) ctx.crop(drag); setDrag(null); }}
            onKeyDown={(e) => { const d = { ArrowDown: k === "t" ? 1 : k === "b" ? -1 : 0, ArrowUp: k === "t" ? -1 : k === "b" ? 1 : 0, ArrowRight: k === "l" ? 1 : k === "r" ? -1 : 0, ArrowLeft: k === "l" ? -1 : k === "r" ? 1 : 0 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); ctx.crop(fit({ t: a.t, b: a.b, l: a.l, r: a.r }, k, a[k] + d * 0.01)); } }}><span /></button>)}</>}
      </div>}</NodeViewWrapper>;
}
const num = (k: string, d: number) => ({ default: d, parseHTML: (e: HTMLElement) => Number(e.getAttribute(`data-${k}`) ?? d), renderHTML: (a: Record<string, unknown>) => ({ [`data-${k}`]: a[k] }) });
export const Shot = Node.create({
  name: "shot", group: "shots", atom: true, selectable: true, draggable: false,
  addAttributes: () => ({ src: { default: "", parseHTML: (e) => e.getAttribute("data-src"), renderHTML: (a) => ({ "data-src": a.src }) }, w: num("w", 100), t: num("t", 0), b: num("b", 0), l: num("l", 0), r: num("r", 0) }),
  parseHTML: () => [{ tag: "div[data-src^='/api/']" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes)],
  addNodeView: () => ReactNodeViewRenderer(View, { stopEvent: ({ event }) => event.target instanceof Element && !!event.target.closest(".grip") }),
});
/** 사진은 글의 맨 바깥에만 둔다. 목록 안에는 들어가지 않는다. */
export const Doc = Node.create({ name: "doc", topNode: true, content: "(block | shots)+" });
