/** 도매꾹 사진은 주소 그대로, 앱에 든 그림은 이름으로 저장돼 있다. */
export const src = (img: string) => img.startsWith("https://") ? img : img ? `/img/${img}.webp` : "/img/t-bag.webp";
