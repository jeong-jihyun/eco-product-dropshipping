import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
/** 공급사 설명 사진을 서버가 대신 받아 온다. 상품에 적힌 주소만 받고, 내부망 주소와 사진이 아닌 것은 거절한다. */
const inner = new BlockList();
for (const [a, n] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) inner.addSubnet(a, n, "ipv4");
for (const [a, n] of [["::", 127], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["64:ff9b::", 96]] as const) inner.addSubnet(a, n, "ipv6");
export const isInner = (ip: string) => inner.check(ip.replace(/^::ffff:(?=\d+\.)/i, ""), ip.includes(".") ? "ipv4" : "ipv6");
export function pubUrl(v: string): string {
  try { const u = new URL(v); return /^https?:$/.test(u.protocol) && !u.port && !u.username && !isIP(u.hostname.replace(/^\[|\]$/g, "")) && u.hostname.includes(".") && !/\.(local|internal|localhost)$/i.test(u.hostname) ? u.href : ""; } catch { return ""; }
}
export function imgType(b: Uint8Array): string {
  const h = String.fromCharCode(...b.slice(0, 12));
  return h.startsWith("\xff\xd8\xff") ? "image/jpeg" : h.startsWith("\x89PNG") ? "image/png" : h.startsWith("GIF8") ? "image/gif" : h.startsWith("RIFF") && h.slice(8) === "WEBP" ? "image/webp" : "";
}
const MAX = 20 * 1024 * 1024;
export async function fetchShot(first: string): Promise<{ type: string; body: ReadableStream<Uint8Array> } | null> {
  let url = pubUrl(first);
  for (let hop = 0; hop < 4 && url; hop++) {
    if (process.env.VERCEL || !process.env.LOCAL_STORE) { const ips = await lookup(new URL(url).hostname, { all: true }); if (!ips.length || ips.some((x) => isInner(x.address))) return null; }
    const r = await fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(20_000), headers: { accept: "image/*", "user-agent": "Mozilla/5.0 (compatible; greenshelf)" } });
    if (r.status >= 300 && r.status < 400) { url = pubUrl(new URL(r.headers.get("location") ?? "", url).href); await r.body?.cancel(); continue; }
    if (!r.ok || !r.body || Number(r.headers.get("content-length") ?? 0) > MAX) return null;
    const rd = r.body.getReader(), head: Uint8Array[] = []; let size = 0;
    while (size < 12) { const { done, value } = await rd.read(); if (done) break; head.push(value); size += value.length; }
    const start = new Uint8Array(size); head.reduce((at, x) => (start.set(x, at), at + x.length), 0);
    const type = imgType(start);
    if (!type) { await rd.cancel(); return null; }
    return { type, body: new ReadableStream({ start: (c) => c.enqueue(start), async pull(c) { const { done, value } = await rd.read(); if (done) return c.close(); if ((size += value.length) > MAX) { await rd.cancel(); return c.error(new Error("사진이 너무 큼")); } c.enqueue(value); }, cancel: () => rd.cancel() }) };
  }
  return null;
}
