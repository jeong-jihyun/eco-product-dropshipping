import * as X from "@e965/xlsx";
import { unlock } from "./unlock.ts";
/** 엑셀, CSV, 이름만 xls인 웹 표를 글자 표로 읽는다. 모두 이 기기에서 한다. */
export type Table = { sheet: string; rows: string[][] };
export const BROKEN = "\u0000깨진 번호";
const MAX_ROWS = 3000, MAX_COLS = 150;
const starts = (b: Uint8Array, ...h: number[]) => h.every((x, i) => b[i] === x);
export class BookError extends Error { kind: "locked" | "wrong" | "unknown"; constructor(kind: "locked" | "wrong" | "unknown") { super(kind); this.kind = kind; } }
export function openBook(b: Uint8Array, pw = ""): X.WorkBook {
  let data = b;
  if (starts(b, 0xd0, 0xcf, 0x11, 0xe0)) {
    const c = X.CFB.read(b, { type: "array" }), part = (n: string) => { const f = X.CFB.find(c, n); return f ? new Uint8Array(f.content as unknown as ArrayLike<number>) : null; }, info = part("EncryptionInfo"), pack = part("EncryptedPackage");
    if (info && pack) {
      if (!pw) throw new BookError("locked");
      let out: Uint8Array | null; try { out = unlock(info, pack, pw); } catch { throw new BookError("unknown"); }
      if (!out) throw new BookError("wrong");
      data = out;
    }
  } else if (!starts(b, 0x50, 0x4b)) {
    let s: string; try { s = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch { s = new TextDecoder("euc-kr").decode(b); }
    if (!s.trim() || s.includes("\u0000")) throw new BookError("unknown");
    try { return X.read(s.replace(/^\ufeff/, ""), { type: "string", raw: true }); } catch { throw new BookError("unknown"); }
  }
  try { return X.read(data, { type: "array", cellNF: true, cellStyles: false }); } catch (e) { throw new BookError(/password/i.test(String(e)) ? "locked" : "unknown"); }
}
function cell(c?: X.CellObject): string {
  if (!c || c.v === undefined || c.v === null) return "";
  if (c.t === "n" && !X.SSF.is_date(String(c.z ?? ""))) { const n = Number(c.v); return Math.abs(n) >= 1e15 ? BROKEN : String(n); }
  return String(c.t === "n" || c.t === "d" ? c.w ?? c.v : c.v).replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim();
}
export function tables(w: X.WorkBook): Table[] {
  return w.SheetNames.flatMap((sheet) => {
    const s = w.Sheets[sheet]; if (!s?.["!ref"]) return [];
    const r = X.utils.decode_range(s["!ref"]), rows: string[][] = [];
    for (let y = 0; y <= Math.min(r.e.r, MAX_ROWS); y++) { const row: string[] = []; for (let x = 0; x <= Math.min(r.e.c, MAX_COLS); x++) row.push(cell(s[X.utils.encode_cell({ r: y, c: x })] as X.CellObject | undefined)); rows.push(row); }
    return [{ sheet, rows }];
  });
}
/** 글자로만 쓴다. 전화번호 앞의 0이 사라지거나 수식으로 바뀌지 않는다. 숫자는 수량만 쓴다. */
const put = (v: string | number): X.CellObject => typeof v === "number" ? { t: "n", v } : { t: "s", v, z: "@" };
export function newBook(head: string[], rows: (string | number)[][], name = "발주서"): Uint8Array {
  const s = X.utils.aoa_to_sheet([head]); rows.forEach((r, y) => r.forEach((v, x) => { s[X.utils.encode_cell({ r: y + 1, c: x })] = put(v); }));
  s["!ref"] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: head.length - 1 } });
  s["!cols"] = head.map((h, x) => ({ wch: Math.min(50, Math.max(h.length * 2, ...rows.map((r) => String(r[x]).length * 1.6)) + 2) }));
  const w = X.utils.book_new(); X.utils.book_append_sheet(w, s, name);
  return new Uint8Array(X.write(w, { type: "array", bookType: "xlsx" }) as ArrayBuffer);
}
/** 받은 양식의 머리글은 그대로 두고 start 줄부터 채운다. 그 아래에 있던 예시 줄은 지운다. */
export function fillBook(file: Uint8Array, sheet: string, start: number, rows: (string | number)[][], ext: string): Uint8Array {
  const w = openBook(file), s = w.Sheets[sheet]; if (!s) throw new BookError("unknown");
  const r = X.utils.decode_range(s["!ref"] ?? "A1");
  for (const k of Object.keys(s)) if (!k.startsWith("!") && X.utils.decode_cell(k).r >= start) delete s[k];
  rows.forEach((row, y) => row.forEach((v, x) => { if (v !== "") s[X.utils.encode_cell({ r: start + y, c: x })] = put(v); }));
  s["!ref"] = X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(start - 1, start + rows.length - 1), c: Math.max(r.e.c, ...rows.map((x) => x.length - 1)) } });
  if (s["!merges"]) s["!merges"] = s["!merges"].filter((m) => m.e.r < start);
  delete s["!autofilter"];
  return new Uint8Array(X.write(w, { type: "array", bookType: ext === "xls" ? "biff8" : ext === "csv" ? "csv" : "xlsx" }) as ArrayBuffer);
}
