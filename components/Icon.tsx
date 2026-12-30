const P = { plus: "M12 5v14M5 12h14", check: "m5 13 5 5 9-11", go: "m9 5 7 7-7 7", find: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14m9 16-4-4" };
export default function Icon({ name }: { name: keyof typeof P }) { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={P[name]} /></svg>; }
