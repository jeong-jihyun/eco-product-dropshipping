import Link from "next/link";
export default function NotFound() { return <div className="empty"><img src="/img/t-dish.webp" alt="" /><h1>찾는 화면이 없습니다</h1><p>상품을 뺐거나 주소가 바뀌었을 수 있습니다.</p><Link href="/" className="btn main">홈으로</Link></div>; }
