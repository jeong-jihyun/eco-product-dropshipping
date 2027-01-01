"use client";
import { useState } from "react";
export default function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [r, setR] = useState("");
  return <div className="tight"><button type="button" className="btn wide" onClick={async () => { try { await navigator.clipboard.writeText(text); setR("ok"); } catch { setR("fail"); } }}>{label}</button>
    {r === "ok" && <p className="note" role="status">{done}</p>}{r === "fail" && <label>복사하지 못했습니다. 아래 글을 길게 눌러 복사하십시오.<textarea readOnly value={text} /></label>}</div>;
}
