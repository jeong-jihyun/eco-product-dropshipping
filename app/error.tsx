"use client";
export default function Error({ reset }: { reset: () => void }) { return <div className="empty"><h1>화면을 불러오지 못했어요</h1><p>저장한 내용은 그대로 있어요. 잠시 뒤에 다시 눌러 주세요.</p><button className="btn main" onClick={reset}>다시 불러오기</button></div>; }
