/** Las piezas de papel: cartel, subtítulo, estrellas de cartón, figuras rayadas con plumón y olas. */
import { useMotionValueEvent, type MotionValue } from 'motion/react';
import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { alto, cartonPath, COLOR, estrella, olas, rasgado, rayones, trazos, type Figura } from '../lib/figuras';

/** Letra que crece hasta llenar el ancho, como en un cartel. */
export function Cartel({ children, color, max = 132, min = 24, como: C = 'h1', className = '' }: { children: string; color?: string; max?: number; min?: number; como?: 'h1' | 'h2' | 'p'; className?: string }) {
  const caja = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = caja.current!, medir = () => { const s = el.firstElementChild as HTMLElement; s.style.fontSize = '100px'; s.style.fontSize = `${Math.max(min, Math.min(max, (el.clientWidth / s.getBoundingClientRect().width) * 99.4))}px`; };
    medir(); const o = new ResizeObserver(medir); o.observe(el); let vivo = true; void document.fonts.ready.then(() => vivo && medir()); return () => { vivo = false; o.disconnect(); };
  }, [children, max, min]);
  return <C ref={caja} className={`cartel ${className}`} style={{ color }}><span>{children}</span></C>;
}
/** Parte un nombre en renglones parejos para que cada uno llene el ancho. */
export const renglones = (t: string, ancho = 13) => {
  const p = t.split(/\s+/), n = Math.min(p.length, Math.max(1, Math.min(3, Math.round(t.length / ancho)))); if (n < 2) return [t]; let mejor = [t], menos = Infinity;
  const probar = (i: number, q: number, van: string[]) => { if (q === 1) { const l = [...van, p.slice(i).join(' ')], m = Math.max(...l.map((x) => x.length)), c = m * 2 - Math.min(...l.map((x) => x.length)); if (c < menos) { menos = c; mejor = l; } return; } for (let j = i + 1; j <= p.length - q + 1; j++) probar(j, q - 1, [...van, p.slice(i, j).join(' ')]); };
  probar(0, n, []); return mejor;
};
export const NombreCartel = ({ nombre, color, max = 118 }: { nombre: string; color?: string; max?: number }) => <h1 className="nombre" aria-label={nombre}>{renglones(nombre).map((r, i) => <Cartel key={r + i} como="p" color={color} max={max}>{r}</Cartel>)}</h1>;

export const Sub = ({ children, className = '' }: { children: ReactNode; className?: string }) => <span className={`sub ${className}`}><span>{children}</span></span>;

export const Carton = ({ id }: { id: string }) => <pattern id={id} width="360" height="360" patternUnits="userSpaceOnUse"><image href="./carton.webp" width="360" height="360" /></pattern>;

/** Cinco estrellas de cartón. La que va a medias está cortada; las que faltan son solo la marca a lápiz. */
export function Estrellas({ valor, talla = 22, semilla = 1, extra, pegar, className = '' }: { valor: number; talla?: number; semilla?: number; extra?: boolean; pegar?: boolean; className?: string }) {
  const id = useId();
  return <span className={`estrellas ${pegar ? 'pegar' : ''} ${className}`} role="img" aria-label={`${valor.toFixed(1)} de 5 estrellas${extra ? ', con estrella extra' : ''}`} style={{ '--t': `${talla}px` } as CSSProperties}>
    {Array.from({ length: 5 }, (_, i) => { const llena = Math.max(0, Math.min(1, valor - i)), d = estrella(semilla + i), gira = ((semilla * (i + 3)) % 17) - 8; return <svg key={i} viewBox="-106 -106 212 212" style={{ '--i': i, '--gira': `${gira}deg` } as CSSProperties} className={llena > 0.04 ? 'pegada' : ''}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={Math.max(5, 130 / talla)} strokeDasharray="17 13" strokeLinejoin="round" opacity=".5" />
      {llena > 0.04 && <g className="carton"><defs><Carton id={`${id}c${i}`} /><clipPath id={`${id}k${i}`}><rect x="-112" y="-112" width={12 + llena * 200 + (llena > 0.96 ? 12 : 0)} height="224" /></clipPath></defs><g clipPath={`url(#${id}k${i})`}><path d={d} fill={`url(#${id}c${i})`} stroke="#7a5630" strokeWidth={Math.max(4, 150 / talla)} strokeLinejoin="round" /></g></g>}
    </svg>; })}
    {extra && <svg viewBox="-112 -112 224 224" className="pegada extra" style={{ '--i': 5, '--gira': '16deg' } as CSSProperties}><g className="carton"><path d={estrella(semilla + 9)} fill={COLOR.azul} /></g></svg>}
  </span>;
}

/** Una figura de cartón que se rellena rayándola. `nivel` va de 0 a 1. */
export function Rayada({ figura, nivel = 1, color = COLOR.azul, className = '', quieta }: { figura: Figura; nivel?: number; color?: string; className?: string; quieta?: boolean }) {
  const id = useId(), d = cartonPath[figura];
  return <svg viewBox="0 0 300 300" className={`rayada ${quieta ? 'quieta' : ''} ${className}`} aria-hidden="true">
    <defs><Carton id={`${id}c`} /><clipPath id={`${id}k`}><path d={d} /></clipPath></defs>
    <g className="recorte"><path d={d} fill={`url(#${id}c)`} stroke={`url(#${id}c)`} strokeWidth="40" strokeLinejoin="bevel" />{figura !== 'estrella' && <path d={trazos[figura]} fill="none" stroke={`url(#${id}c)`} strokeWidth="34" strokeLinejoin="bevel" strokeLinecap="square" />}</g>
    <g clipPath={`url(#${id}k)`}>{rayones[figura].slice(0, quieta ? 1 : 3).map((r, i) => <path key={i} className={`cuadro c${i}`} d={r} fill="none" stroke={color} strokeWidth="13.5" strokeLinecap="round" strokeLinejoin="round" pathLength={100} strokeDasharray="100 200" strokeDashoffset={100 - nivel * 100} opacity={nivel > 0.004 ? 0.93 : 0} />)}</g>
    <g fill="none" stroke="#0b0b0c" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} />{trazos[figura] && <path d={trazos[figura]} />}</g>
  </svg>;
}
/** La misma figura, pero para el dedo: el cartón se queda quieto en su capa y solo se mueve la tinta. */
export function RayadaViva({ figura, mv, color }: { figura: Figura; mv: MotionValue<number>; color: string }) {
  const id = useId(), d = cartonPath[figura], tinta = useRef<SVGGElement>(null);
  const pintar = (x: number) => { for (const p of tinta.current?.children ?? []) { const s = (p as SVGElement).style; s.strokeDashoffset = String(100 - x * 20); s.opacity = x > 0.02 ? '.93' : '0'; } };
  useLayoutEffect(() => pintar(mv.get()), [figura]); useMotionValueEvent(mv, 'change', pintar); const caja = { viewBox: '0 0 300 300', 'aria-hidden': true } as const;
  return <span className="viva">
    <svg {...caja} className="rayada"><defs><Carton id={`${id}c`} /></defs><g className="recorte"><path d={d} fill={`url(#${id}c)`} stroke={`url(#${id}c)`} strokeWidth="40" strokeLinejoin="bevel" /><path d={trazos[figura]} fill="none" stroke={`url(#${id}c)`} strokeWidth="34" strokeLinejoin="bevel" strokeLinecap="square" /></g></svg>
    <svg {...caja} className="rayada"><defs><clipPath id={`${id}k`}><path d={d} /></clipPath></defs><g clipPath={`url(#${id}k)`}><g ref={tinta}>{rayones[figura].map((r, i) => <path key={i} className={`cuadro c${i}`} d={r} fill="none" stroke={color} strokeWidth="13.5" strokeLinecap="round" strokeLinejoin="round" pathLength={100} strokeDasharray="100 200" />)}</g></g><g fill="none" stroke="#0b0b0c" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /><path d={trazos[figura]} /></g></svg>
  </span>;
}
/** La figura que todavía no toca: solo la marca a lápiz de dónde va. */
export const Lapiz = ({ figura }: { figura: Figura }) => <svg viewBox="0 0 300 300" className="rayada lapiz" aria-hidden="true"><path d={cartonPath[figura]} fill="none" stroke="currentColor" strokeWidth="9" strokeDasharray="22 18" strokeLinejoin="round" /></svg>;

/** Cinco estrellas que se llenan en vivo mientras se califica. */
export function EstrellasVivas({ mv, semilla, extra }: { mv: MotionValue<number>; semilla: number; extra?: boolean }) {
  const id = useId(), caja = useRef<HTMLSpanElement>(null);
  const pintar = (x: number) => caja.current?.querySelectorAll<HTMLElement>('.corte').forEach((c, i) => { const n = Math.max(0, Math.min(1, x - i)); c.style.clipPath = `inset(-12% ${n > 0.96 ? -12 : 100 - (n < 0.04 ? -20 : 6 + n * 88)}% -12% -12%)`; });
  useLayoutEffect(() => pintar(mv.get()), []); useMotionValueEvent(mv, 'change', pintar);
  return <span ref={caja} className="vivas" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => { const d = estrella(semilla + i); return <span key={i} className="una" style={{ rotate: `${((semilla * (i + 3)) % 17) - 8}deg` }}><svg viewBox="-106 -106 212 212"><path d={d} fill="none" stroke="#0b0b0c" strokeWidth="6" strokeDasharray="17 13" strokeLinejoin="round" opacity=".45" /></svg><span className="corte"><svg viewBox="-106 -106 212 212"><defs><Carton id={`${id}${i}`} /></defs><path d={d} transform="translate(1 6)" fill="#0b0b0c" opacity=".22" /><path d={d} fill={`url(#${id}${i})`} stroke="#7a5630" strokeWidth="5" strokeLinejoin="round" /></svg></span></span>; })}{extra && <span className="una sexta"><svg viewBox="-106 -106 212 212"><path d={estrella(semilla + 9)} fill={COLOR.azul} /></svg></span>}</span>;
}
/** A qué altura del dibujo queda cada nivel, para poner las marcas y leer el dedo. */
export const alturaDe = (f: Figura, n: number) => { const [a, b] = alto[f]; return b - (b - a) * n; };

export const Olas = ({ color = COLOR.azul, className = '' }: { color?: string; className?: string }) => <svg className={`olas ${className}`} viewBox="0 0 400 44" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{olas.map((g, i) => <g key={i} className={`cuadro c${i}`} fill="none" stroke={color} strokeWidth="4.6" strokeLinecap="round">{g.map((d) => <path key={d} d={d} />)}</g>)}</svg>;

/** El cartel de arriba de cada pantalla: una hoja de color, rasgada abajo, y a veces un ave parada en la orilla. */
export const Poster = ({ color, children, ave, semilla = 1, className = '' }: { color: string; children: ReactNode; ave?: ReactNode; semilla?: number; className?: string }) => { const [fibra, hoja] = rasgado(semilla); return <header className={`poster ${className}`} style={{ '--c': color } as CSSProperties}>{children}<Olas color="#ffffff70" />{ave}<svg className="rasgado" viewBox="0 0 400 26" preserveAspectRatio="none" aria-hidden="true"><path d={fibra} fill="#fff" opacity=".62" /><path d={hoja} fill="#fff" /></svg></header>; };

/** Mueve el foco adentro al abrir y lo devuelve al cerrar. */
export const useFoco = () => { const r = useRef<HTMLDivElement>(null); useEffect(() => { const antes = document.activeElement as HTMLElement | null; r.current?.focus({ preventScroll: true }); return () => antes?.focus?.({ preventScroll: true }); }, []); return r; };
