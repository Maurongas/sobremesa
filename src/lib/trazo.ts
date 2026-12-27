/** Lo que se dibuja con el dedo, en una caja de 100 × 100 y sin puntos de más, para que quepa en un link. */
export type P = [number, number];
const lejosDe = ([x, y]: P, [a, b]: P, [c, d]: P) => { const l = Math.hypot(c - a, d - b); return l ? Math.abs((c - a) * (b - y) - (a - x) * (d - b)) / l : Math.hypot(x - a, y - b); };
const quitar = (l: P[], e: number): P[] => { if (l.length < 3) return l; let k = 0, m = 0; for (let i = 1; i < l.length - 1; i++) { const d = lejosDe(l[i], l[0], l[l.length - 1]); if (d > m) { m = d; k = i; } } return m > e ? [...quitar(l.slice(0, k + 1), e).slice(0, -1), ...quitar(l.slice(k), e)] : [l[0], l[l.length - 1]]; };
const n = (x: number) => String(Math.round(Math.max(0, Math.min(100, x))));
/** Pasa los puntos a curvas suaves por los puntos medios. */
export const trazar = (rayas: P[][], e = 1.1) => rayas.filter((r) => r.length).map((r) => { const l = quitar(r, e); if (l.length < 2 || (l.length === 2 && l[0][0] === l[1][0] && l[0][1] === l[1][1])) return `M${n(l[0][0])} ${n(l[0][1])}L${n(l[0][0])} ${n(l[0][1] + 1)}`; let d = `M${n(l[0][0])} ${n(l[0][1])}`; for (let i = 1; i < l.length - 1; i++) d += `Q${n(l[i][0])} ${n(l[i][1])} ${n((l[i][0] + l[i + 1][0]) / 2)} ${n((l[i][1] + l[i + 1][1]) / 2)}`; return `${d}L${n(l[l.length - 1][0])} ${n(l[l.length - 1][1])}`; }).join('');
export const esTrazo = (d: unknown): d is string => typeof d === 'string' && d.length < 4000 && /^[MLQ\d ]+$/.test(d);
