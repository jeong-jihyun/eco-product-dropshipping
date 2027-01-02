import { cbc, ecb } from "@noble/ciphers/aes.js";
import { sha1 } from "@noble/hashes/legacy.js";
import { sha256, sha384, sha512 } from "@noble/hashes/sha2.js";
/** 비밀번호가 걸린 엑셀(.xlsx)을 이 기기에서 연다. 비밀번호와 파일은 서버로 보내지 않는다. */
type Hash = (b: Uint8Array) => Uint8Array;
const HASH: Record<string, Hash> = { SHA1: sha1, SHA256: sha256, SHA384: sha384, SHA512: sha512 };
const cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of a) { o.set(x, at); at += x.length; } return o; };
const le = (n: number) => new Uint8Array([n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]);
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const utf16 = (s: string) => { const o = new Uint8Array(s.length * 2); for (let i = 0; i < s.length; i++) { o[i * 2] = s.charCodeAt(i) & 255; o[i * 2 + 1] = s.charCodeAt(i) >> 8; } return o; };
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((x, i) => x === b[i]);
const fit = (b: Uint8Array, n: number, pad: number) => { const o = new Uint8Array(n).fill(pad); o.set(b.subarray(0, n)); return o; };
const size = (p: Uint8Array) => new DataView(p.buffer, p.byteOffset).getUint32(0, true);
const spin = (h: Hash, salt: Uint8Array, pw: string, n: number) => { let k = h(cat(salt, utf16(pw))); const buf = new Uint8Array(4 + k.length); for (let i = 0; i < n; i++) { buf[0] = i; buf[1] = i >>> 8; buf[2] = i >>> 16; buf[3] = i >>> 24; buf.set(k, 4); k = h(buf); } return k; };
/** 비밀번호가 틀리면 null, 모르는 방식이면 오류 */
export function unlock(info: Uint8Array, pack: Uint8Array, pw: string): Uint8Array | null {
  const v = new DataView(info.buffer, info.byteOffset), major = v.getUint16(0, true), minor = v.getUint16(2, true);
  return major === 4 && minor === 4 ? agile(new TextDecoder().decode(info.subarray(8)), pack, pw) : minor === 2 ? standard(info, pack, pw) : bad();
}
const bad = (): never => { throw new Error("locked-kind"); };
function agile(xml: string, pack: Uint8Array, pw: string) {
  const tag = (n: string) => { const m = new RegExp(`<(?:\\w+:)?${n}\\s([^>]*)>`).exec(xml)?.[1] ?? bad(); return (k: string) => new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(m)?.[1] ?? ""; };
  const d = tag("keyData"), e = tag("encryptedKey"), h = HASH[e("hashAlgorithm")], dh = HASH[d("hashAlgorithm")], turns = Number(e("spinCount"));
  if (!h || !dh || e("cipherAlgorithm") !== "AES" || e("cipherChaining") !== "ChainingModeCBC" || !(turns >= 0 && turns <= 1e6)) bad();
  const salt = b64(e("saltValue")), base = spin(h, salt, pw, turns), bits = Number(e("keyBits")) / 8, iv = fit(salt, Number(e("blockSize")), 0x36);
  const open = (block: number[], v: string) => cbc(fit(h(cat(base, new Uint8Array(block))), bits, 0x36), iv, { disablePadding: true }).decrypt(b64(v));
  const input = open([0xfe, 0xa7, 0xd2, 0x76, 0x3b, 0x4b, 0x9e, 0x79], e("encryptedVerifierHashInput")).subarray(0, Number(e("saltSize"))), want = open([0xd7, 0xaa, 0x0f, 0x6d, 0x30, 0x61, 0x34, 0x4e], e("encryptedVerifierHashValue")).subarray(0, Number(e("hashSize")));
  if (!same(h(input), want)) return null;
  const key = open([0x14, 0x6e, 0x0b, 0xe7, 0xab, 0xac, 0xd0, 0xd6], e("encryptedKeyValue")).subarray(0, Number(d("keyBits")) / 8), ds = b64(d("saltValue")), bs = Number(d("blockSize")), total = size(pack), body = pack.subarray(8), out = new Uint8Array(body.length);
  for (let i = 0, at = 0; at < body.length; i++, at += 4096) { const part = body.subarray(at, at + 4096), n = part.length - part.length % 16; out.set(cbc(key, fit(dh(cat(ds, le(i))), bs, 0x36), { disablePadding: true }).decrypt(part.subarray(0, n)), at); }
  return out.subarray(0, total);
}
function standard(info: Uint8Array, pack: Uint8Array, pw: string) {
  const v = new DataView(info.buffer, info.byteOffset), head = v.getUint32(8, true), bits = v.getUint32(12 + 16, true) || 128, at = 12 + head, salt = info.subarray(at + 4, at + 20);
  if (![0x660e, 0x660f, 0x6610].includes(v.getUint32(12 + 8, true))) bad();
  const last = sha1(cat(spin(sha1, salt, pw, 50000), le(0))), x = (p: number) => { const b = new Uint8Array(64).fill(p); last.forEach((c, i) => { b[i] ^= c; }); return sha1(b); }, key = cat(x(0x36), x(0x5c)).subarray(0, bits / 8), open = (b: Uint8Array) => ecb(key, { disablePadding: true }).decrypt(b);
  if (!same(sha1(open(info.subarray(at + 20, at + 36))), open(info.subarray(at + 40, at + 72)).subarray(0, 20))) return null;
  const body = pack.subarray(8); return open(body.subarray(0, body.length - body.length % 16)).subarray(0, size(pack));
}
