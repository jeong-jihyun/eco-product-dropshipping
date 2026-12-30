import { randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { dbReady } from "./db";
import { enabledProviders } from "./oauth";
import { closeSession, openSession, sessionUser, type User } from "./store";

const NAME = "gs_session", DAYS = 90;
export const randomToken = (n = 32) => randomBytes(n).toString("base64url");
export const loginReady = () => dbReady && enabledProviders().length > 0;
export async function startSession(uid: string) {
  const token = randomToken();
  await openSession(token, uid, DAYS);
  (await cookies()).set(NAME, token, { httpOnly: true, secure: !!process.env.VERCEL, sameSite: "lax", path: "/", maxAge: DAYS * 86400 });
}
export const currentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(NAME)?.value;
  return token && dbReady ? sessionUser(token) : null;
});
/** 로그인한 사람만. 아니면 로그인한 뒤 돌아올 곳을 들고 로그인 화면으로 보낸다. */
export async function requireUser(next: string): Promise<User> { return (await currentUser()) ?? redirect(`/login?next=${encodeURIComponent(next)}`); }
export async function endSession() {
  const jar = await cookies(), token = jar.get(NAME)?.value;
  if (token && dbReady) await closeSession(token);
  jar.delete(NAME);
}
