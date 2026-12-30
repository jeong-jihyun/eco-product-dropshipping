/** 휴대폰에서 복사하며 흔히 생기는 흠(굽은 따옴표, 줄바꿈, 빠진 바깥 괄호)을 바로잡아 서비스 계정 열쇠를 읽는다. */
type Key = { project_id: string; client_email: string; private_key: string };
export function readKey(raw: string): Key {
  const s0 = raw.replace(/[\uFEFF\u200B-\u200D\u2060]/g, "").replace(/\u00A0/g, " ").replace(/[\u201C\u201D\u201E\u2033]/g, '"').trim();
  let s = s0;
  if (!s.startsWith("{") && s.startsWith('"')) s = "{" + s;
  if (s.startsWith("{") && !s.endsWith("}")) s = s.replace(/,\s*$/, "") + "}";
  // 화면에서 접힌 줄은 글자 사이 어디든 끼어들 수 있다. 줄바꿈은 뜻이 없으므로 모두 지운다.
  const k = JSON.parse(s.replace(/[\r\n\u2028\u2029]+/g, "")) as Partial<Key>;
  const pem = /-+\s*BEGIN\s*PRIVATE\s*KEY\s*-+([\s\S]*?)-+\s*END\s*PRIVATE\s*KEY\s*-+/.exec(k.private_key ?? "");
  if (!k.project_id || !k.client_email || !pem) throw new SyntaxError("필요한 항목이 없음");
  const body = pem[1].replace(/\\n|\s/g, "");
  return { project_id: k.project_id.replace(/\s/g, ""), client_email: k.client_email.replace(/\s/g, ""), private_key: `-----BEGIN PRIVATE KEY-----\n${body.match(/.{1,64}/g)?.join("\n")}\n-----END PRIVATE KEY-----\n` };
}
/** 값은 드러내지 않고 모양만 적는다. 온전한 열쇠는 2,300자 안팎이다. */
export function keyShape(raw: string) {
  const has = (t: string) => raw.includes(t);
  return { length: raw.length, open: raw.trimStart().startsWith("{"), close: raw.trimEnd().endsWith("}"), quotes: (raw.match(/"/g) ?? []).length, curly: /[\u201C\u201D]/.test(raw), fields: ["type", "project_id", "private_key_id", "private_key\"", "client_email", "client_id", "token_uri", "universe_domain"].filter(has).length, begin: has("BEGIN PRIVATE KEY"), end: has("END PRIVATE KEY") };
}
