import { unstable_rethrow } from "next/navigation";
/** 인터넷이 끊겨도 화면과 쓰던 내용을 그대로 두고 안내만 보인다. 로그인 화면으로 보내는 것은 그대로 지나간다. */
export const safe = <T extends { error?: string }>(run: (s: T, f: FormData) => Promise<T>) => async (s: T, f: FormData): Promise<T> => {
  try { return await run(s, f); } catch (e) { unstable_rethrow(e); return { error: "연결이 끊겨 처리하지 못했습니다. 쓰던 내용은 그대로 있습니다. 인터넷을 확인하고 다시 눌러 주십시오." } as T; }
};
