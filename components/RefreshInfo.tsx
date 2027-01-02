"use client";
import { useActionState } from "react";
import { refreshInfo, type Result } from "@/app/actions";
import { safe } from "@/lib/safe";
import Submit from "./Submit";
export default function RefreshInfo({ id }: { id: string }) {
  const [r, run] = useActionState<Result, FormData>(safe(refreshInfo), {});
  return <form action={run} className="tight"><input type="hidden" name="id" value={id} /><Submit className="btn sm" busy="가져오는 중">제품 정보 다시 가져오기</Submit>{r.error && <p className="note bad" role="alert">{r.error}</p>}{r.ok && <p className="note" role="status">{r.ok}</p>}</form>;
}
