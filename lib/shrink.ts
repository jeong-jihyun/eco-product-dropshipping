/** 휴대폰 사진은 커서 그대로 못 올린다. 긴 쪽을 줄인 JPG로 바꾸고, 못 줄이면 원본을 보낸다. 세로로 긴 상세 사진은 폭을 지킨다. */
export async function shrink(f: File, max = 2400): Promise<File> {
  if (!f.type.startsWith("image/") || f.size < 1.5e6) return f;
  try {
    const b = await createImageBitmap(f), long = b.height > b.width * 3, k = long ? Math.min(1, 1000 / b.width, 16000 / b.height) : Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement("canvas");
    c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.7, 0.55]) { const out = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", q)); if (out && out.size < 4 * 1024 * 1024) return out.size < f.size ? new File([out], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f; }
  } catch { /* 원본으로 보낸다 */ }
  return f;
}
