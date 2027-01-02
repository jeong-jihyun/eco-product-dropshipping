"use client";
import { closeHistory } from "@tiptap/pm/history";
import { NodeSelection, TextSelection, type Transaction } from "@tiptap/pm/state";
import { EditorContent, useEditor, useEditorState, type Editor as Ed, type JSONContent } from "@tiptap/react";
import { Color, TextStyle } from "@tiptap/extension-text-style";
import TextAlign from "@tiptap/extension-text-align";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { uploadPic } from "@/app/actions";
import { COLORS, docText } from "@/lib/page";
import { shrink } from "@/lib/shrink";
import { Doc, ModeContext, Shot, type Mode } from "./Shot";
export type State = { dirty: boolean; busy: boolean; count: number; shots: number };
type P = { id: string; doc: string; saved: boolean; shots: number; blocked: boolean; locked: boolean; api: RefObject<(() => string) | null>; onState: (s: State) => void };
/** 끝이 사진이면 그 아래에 글을 쓸 줄을 하나 둔다. */
const open = (doc: string): JSONContent => { const d = JSON.parse(doc) as JSONContent, c = d.content ?? []; return c.at(-1)?.type === "paragraph" ? d : { ...d, content: [...c, { type: "paragraph" }] }; };
const shotAt = (e: Ed) => { const s = e.state.selection; return s instanceof NodeSelection && s.node.type.name === "shot" ? { pos: s.from, node: s.node } : null; };
const icon = (d: string) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
export default function Editor(p: P) {
  const files = useRef<(l: File[]) => void>(() => {}), e = useEditor({
    immediatelyRender: false, content: open(p.doc),
    extensions: [Doc, Shot, StarterKit.configure({ document: false, heading: { levels: [2, 3] }, code: false, codeBlock: false, blockquote: false, strike: false, link: false }), TextStyle, Color, TextAlign.configure({ types: ["heading", "paragraph"], alignments: ["left", "center"] })],
    editorProps: {
      attributes: { role: "textbox", "aria-multiline": "true", "aria-label": "판매처에 올릴 글" },
      transformPastedHTML: (h) => h.includes("data-pm-slice") ? h : h.replace(/<img[^>]*>/gi, "").replace(/\sstyle=("[^"]*"|'[^']*')/gi, ""),
      handlePaste: (_, ev) => { const f = images(ev.clipboardData?.files); if (!f.length) return false; files.current(f); return true; },
      handleDrop: (_, ev) => { const f = images(ev.dataTransfer?.files); if (!f.length) return false; ev.preventDefault(); files.current(f); return true; },
    },
  });
  return e ? <Desk {...p} e={e} files={files} /> : <div className="edit wait" aria-busy="true"><p className="mute">편집기를 준비하고 있습니다.</p></div>;
}
function Desk({ id, doc, saved, shots, blocked, locked, api, onState, e, files }: P & { e: Ed; files: RefObject<(l: File[]) => void> }) {
  const [mode, setMode] = useState<Mode>(""), [pick, setPick] = useState<"" | "add" | "swap">(""), [pal, setPal] = useState(false), [big, setBig] = useState(false), [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const [base, setBase] = useState(() => JSON.stringify(e.getJSON())), last = useRef(doc);
  useEffect(() => { const moved = () => { setMode(""); setPal(false); }; e.on("selectionUpdate", moved); return () => { e.off("selectionUpdate", moved); }; }, [e]);
  const s = useEditorState({ editor: e, selector: ({ editor: x }) => ({ shot: shotAt(x)?.node.attrs ?? null, h2: x.isActive("heading", { level: 2 }), h3: x.isActive("heading", { level: 3 }), b: x.isActive("bold"), u: x.isActive("underline"), c: x.isActive({ textAlign: "center" }), ul: x.isActive("bulletList"), ol: x.isActive("orderedList"), undo: x.can().undo(), redo: x.can().redo(), color: String(x.getAttributes("textStyle").color ?? ""), json: JSON.stringify(x.getJSON()) }) });
  const dirty = s.json !== base, count = docText(JSON.parse(s.json)).length, used = s.json.split('"type":"shot"').length - 1;
  useEffect(() => { api.current = () => JSON.stringify(e.getJSON()); }, [e, api]);
  useEffect(() => { onState({ dirty, busy: !!busy, count, shots: used }); }, [e, dirty, busy, count, used, onState]);
  useEffect(() => { e.setEditable(!locked, false); }, [e, locked]);
  /** 저장한 글이 바뀌면(점검, 문장 지우기) 편집기도 맞춘다. 저장 전에 고치던 글은 덮지 않는다. */
  useEffect(() => {
    if (last.current === doc) return;
    last.current = doc;
    if (!saved && JSON.stringify(e.getJSON()) !== base) return;
    const top = e.view.dom.parentElement?.scrollTop ?? 0;
    e.commands.setContent(open(doc), { emitUpdate: false }); setBase(JSON.stringify(e.getJSON()));
    e.view.dispatch(e.state.tr.setMeta("addToHistory", false));
    requestAnimationFrame(() => { if (e.view.dom.parentElement) e.view.dom.parentElement.scrollTop = top; });
  }, [e, doc, saved, base]);
  useEffect(() => { document.body.style.overflow = big ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [big]);
  useEffect(() => {
    if (!dirty) return;
    const leave = (x: BeforeUnloadEvent) => x.preventDefault();
    const go = (x: MouseEvent) => { const a = x.target instanceof Element ? x.target.closest("a") : null; if (a && a.target !== "_blank" && !a.download && !a.getAttribute("href")?.startsWith("#") && new URL(a.href).pathname !== location.pathname && !confirm("저장하지 않은 글이 있습니다. 저장하지 않고 나가시겠습니까?")) { x.preventDefault(); x.stopPropagation(); } };
    addEventListener("beforeunload", leave); document.addEventListener("click", go, true);
    return () => { removeEventListener("beforeunload", leave); document.removeEventListener("click", go, true); };
  }, [dirty]);
  /** 사진 작업은 되돌리기 한 번에 하나씩 */
  const send = (tr: Transaction) => e.view.dispatch(closeHistory(tr));
  const show = () => setTimeout(() => e.view.dom.querySelector(".shot.on")?.scrollIntoView({ block: "nearest" }), 50);
  const put = (srcs: string[]) => {
    const now = shotAt(e), nodes = srcs.map((src) => e.schema.nodes.shot.create({ src })), tr = e.state.tr;
    if (!nodes.length) return;
    if (pick === "swap" && now) { tr.setNodeMarkup(now.pos, undefined, { ...nodes[0].attrs, w: now.node.attrs.w }); tr.setSelection(NodeSelection.create(tr.doc, now.pos)); }
    else {
      const $f = e.state.selection.$from, top = $f.depth ? $f.node(1) : null, blank = top?.type.name === "paragraph" && !top.content.size && $f.index(0) < e.state.doc.childCount - 1;
      const at = top ? blank ? $f.before(1) : $f.after(1) : e.state.selection.to;
      if (blank) tr.delete(at, at + top!.nodeSize);
      tr.insert(at, nodes); tr.setSelection(NodeSelection.create(tr.doc, at + nodes.length - 1));
    }
    send(tr); e.view.dom.blur(); show(); setPick("");
  };
  const upload = async (list: File[]) => {
    setErr(""); const done: string[] = [];
    for (const [i, f] of list.slice(0, 20).entries()) {
      setBusy(`사진을 올리는 중입니다 (${i + 1}/${Math.min(20, list.length)})`);
      const d = new FormData(); d.set("id", id); d.set("file", await shrink(f));
      const r = (d.get("file") as File).size > 4 * 1024 * 1024 ? { error: "사진이 4MB보다 큽니다. 더 작은 사진으로 올려 주십시오." } : await uploadPic(d).catch(() => ({ error: "사진을 올리지 못했습니다. 인터넷 연결을 확인하고 다시 올려 주십시오." }));
      if ("error" in r) { setErr(r.error); break; }
      done.push(r.src);
    }
    setBusy(""); put(done);
  };
  files.current = (l) => void upload(l);
  const attrs = (a: Record<string, unknown>) => { const n = shotAt(e); if (!n) return; const tr = e.state.tr.setNodeMarkup(n.pos, undefined, { ...n.node.attrs, ...a }); send(tr.setSelection(NodeSelection.create(tr.doc, n.pos))); };
  const move = (d: -1 | 1) => {
    const n = shotAt(e), i = n ? e.state.doc.resolve(n.pos).index() : 0; if (!n || i + d < 0 || i + d >= e.state.doc.childCount) return;
    const to = d < 0 ? n.pos - e.state.doc.child(i - 1).nodeSize : n.pos + e.state.doc.child(i + 1).nodeSize, tr = e.state.tr.delete(n.pos, n.pos + 1).insert(to, n.node);
    send(tr.setSelection(NodeSelection.create(tr.doc, to))); show();
  };
  const split = (y: number) => {
    const n = shotAt(e); if (!n) return; const a = n.node.attrs, f = Math.round((a.t + y * (1 - a.t - a.b)) * 1e4) / 1e4;
    if (f - a.t < 0.01 || 1 - a.b - f < 0.01) return;
    const tr = e.state.tr.replaceWith(n.pos, n.pos + 1, [n.node.type.create({ ...a, b: Math.round((1 - f) * 1e4) / 1e4 }), n.node.type.create({ ...a, t: f })]);
    send(tr.setSelection(NodeSelection.create(tr.doc, n.pos + 1))); setMode("");
  };
  const under = () => { const n = shotAt(e); if (!n) return; const tr = e.state.tr.insert(n.pos + 1, e.schema.nodes.paragraph.create()); send(tr.setSelection(TextSelection.create(tr.doc, n.pos + 2)).scrollIntoView()); e.view.focus(); };
  const run = () => e.chain().focus();
  const B = ({ on, name, go, children, off }: { on?: boolean; name: string; go: () => void; children: ReactNode; off?: boolean }) => <button type="button" aria-label={name} title={name} aria-pressed={on} disabled={off || locked} onMouseDown={(x) => x.preventDefault()} onClick={go}>{children}</button>;
  return <div className={big ? "edit big" : "edit"}>
    <div className="bar2" role="toolbar" aria-label="편집 도구">
      {s.shot ? mode ? <><p>{mode === "crop" ? "초록 손잡이를 끌어 남길 부분을 정하십시오." : "사진에서 나눌 위치를 누르십시오."}</p>{mode === "crop" && B({ name: "사진 원래대로", go: () => attrs({ t: 0, b: 0, l: 0, r: 0 }), children: "원래대로" })}{B({ name: mode === "crop" ? "자르기 끝내기" : "나누기 그만두기", on: true, go: () => setMode(""), children: mode === "crop" ? "자르기 끝내기" : "그만두기" })}</>
        : <>{B({ name: "사진 위로", go: () => move(-1), children: "위로" })}{B({ name: "사진 아래로", go: () => move(1), children: "아래로" })}{([[50, "작게"], [75, "중간"], [100, "전체"]] as const).map(([w, t]) => <span key={w}>{B({ name: `사진 ${t}`, on: s.shot!.w === w, go: () => attrs({ w }), children: t })}</span>)}{B({ name: "사진 자르기", go: () => setMode("crop"), children: "자르기" })}{B({ name: "사진 나누기", go: () => setMode("split"), children: "나누기" })}{B({ name: "사진 바꾸기", go: () => setPick("swap"), children: "바꾸기" })}{B({ name: "사진 지우기", go: () => { const n = shotAt(e); if (n) send(e.state.tr.delete(n.pos, n.pos + 1)); }, children: "지우기" })}{B({ name: "사진 아래에 글 쓰기", go: under, children: "아래에 글 쓰기" })}</>
        : <>{B({ name: "사진 넣기", on: pick === "add", go: () => setPick(pick ? "" : "add"), children: <>{icon("M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01")}사진 넣기</> })}{B({ name: "제목", on: s.h2, go: () => run().toggleHeading({ level: 2 }).run(), children: "제목" })}{B({ name: "작은 제목", on: s.h3, go: () => run().toggleHeading({ level: 3 }).run(), children: "작은 제목" })}{B({ name: "굵게", on: s.b, go: () => run().toggleBold().run(), children: <b>가</b> })}{B({ name: "밑줄", on: s.u, go: () => run().toggleUnderline().run(), children: <u>가</u> })}{B({ name: "글자색", on: pal, go: () => setPal(!pal), children: <span className="ink" style={{ borderColor: s.color || "var(--ink)" }}>가</span> })}{B({ name: "가운데 정렬", on: s.c, go: () => run().setTextAlign(s.c ? "left" : "center").run(), children: icon("M4 6h16M7 12h10M5 18h14") })}{B({ name: "점 목록", on: s.ul, go: () => run().toggleBulletList().run(), children: icon("M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01") })}{B({ name: "번호 목록", on: s.ol, go: () => run().toggleOrderedList().run(), children: icon("M10 6h10M10 12h10M10 18h10M4 4.5 5.5 4v4M4 14h3l-3 4h3") })}{B({ name: "가로줄", go: () => run().setHorizontalRule().run(), children: icon("M4 12h16") })}</>}
      {!mode && <>{B({ name: "되돌리기", off: !s.undo, go: () => e.chain().undo().run(), children: icon("M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6") })}{B({ name: "다시 하기", off: !s.redo, go: () => e.chain().redo().run(), children: icon("m15 7 5 5-5 5M20 12H10a6 6 0 0 0-6 6") })}{B({ name: big ? "작게 보기" : "크게 보기", on: big, go: () => setBig(!big), children: big ? "편집 마치기" : "크게 보기" })}</>}
    </div>
    {pal && <div className="bar2 sub2" role="group" aria-label="글자색 고르기">{COLORS.map(([n, c]) => <span key={n}>{B({ name: `글자색 ${n}`, on: s.color === c, go: () => { if (c) run().setColor(c).run(); else run().unsetColor().run(); setPal(false); }, children: <><i style={{ background: c || "var(--ink)" }} />{n}</> })}</span>)}</div>}
    {pick && <div className="pick stack"><div className="row between"><b>{pick === "swap" ? "바꿀 사진 고르기" : "사진 넣기"}</b><button type="button" className="btn sm" onClick={() => setPick("")}>닫기</button></div>
      <label>내 사진 올리기<input type="file" accept="image/jpeg,image/png,image/webp" multiple={pick === "add"} disabled={!!busy} onChange={(x) => { const l = images(x.target.files); x.target.value = ""; if (l.length) void upload(l); }} /></label>
      {blocked ? <p className="note warn">공급사가 사진 사용을 허용하지 않은 상품입니다. 직접 촬영한 사진을 올려 주십시오.</p> : shots > 0 && <><div className="row between"><b>공급사 사진 {shots}장</b>{pick === "add" && shots > 1 && <button type="button" className="btn sm soft" onClick={() => put([...Array(shots).keys()].map((n) => `/api/shot/${id}/${n}`))}>모두 넣기</button>}</div>
        <div className="thumbs">{[...Array(shots).keys()].map((n) => <button key={n} type="button" aria-label={`공급사 사진 ${n + 1} 넣기`} onClick={() => put([`/api/shot/${id}/${n}`])}><img src={`/api/shot/${id}/${n}`} alt="" loading="lazy" /></button>)}</div></>}</div>}
    {busy && <p className="note" role="status">{busy}</p>}{err && <p className="note bad" role="alert">{err}</p>}
    <ModeContext value={{ mode, split, crop: attrs }}><EditorContent editor={e} className="paper" /></ModeContext></div>;
}
const images = (l?: FileList | null) => [...(l ?? [])].filter((f) => f.type.startsWith("image/"));
