"use client";
import { useState, type ReactNode } from "react";
import Submit from "./Submit";
/** 되돌릴 수 없는 일은 한 번 더 묻는다. */
export default function Ask({ action, label, ask, yes, children }: { action: (f: FormData) => void; label: string; ask: string; yes: string; children: ReactNode }) {
  const [on, setOn] = useState(false);
  return on ? <form action={action} className="note bad tight" role="alertdialog" aria-label={label}>{children}<p>{ask}</p><div className="row"><Submit className="btn sm danger" busy="지우는 중">{yes}</Submit><button type="button" className="btn sm" onClick={() => setOn(false)}>그만두기</button></div></form> : <button type="button" className="btn sm" onClick={() => setOn(true)}>{label}</button>;
}
