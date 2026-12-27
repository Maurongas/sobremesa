/** Las aves de la bahía: una por pantalla, cambia cada día y, si la tocas, brinca. */
import { motion, useAnimate } from 'motion/react';
import type { CSSProperties } from 'react';
import { AVES, NOMBRE_AVE, PLUMAS, VUELO, type Ave, type Pieza } from '../lib/aves';
import { useIr } from '../lib/ir';
import { papel } from '../lib/sonido';
import { quieto } from '../lib/vuelo';

const Dibujo = ({ p, className }: { p: Pieza[]; className?: string }) => <svg viewBox="-12 -12 226 216" className={className} aria-hidden="true"><g fill="#fff" stroke="#fff" strokeWidth="20" strokeLinejoin="round" strokeLinecap="round">{p.map((x) => <path key={x.d} d={x.d} fill={x.f ? undefined : 'none'} />)}</g><g strokeLinejoin="round" strokeLinecap="round">{p.map((x, i) => <path key={i} d={x.d} fill={x.f ?? 'none'} stroke={x.c ?? '#0b0b0c'} strokeWidth={x.s ?? 5} />)}</g></svg>;
export const Pajaro = ({ ave, talla = 80, className = '' }: { ave: Ave; talla?: number; className?: string }) => <span className={`ave ${className}`} style={{ '--a': `${talla}px` } as CSSProperties}><Dibujo p={PLUMAS[ave]} /></span>;

const DIA = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
export const aveDe = (donde: number): Ave => AVES[(DIA + donde) % AVES.length];
export function Cameo({ ave, talla = 78, voltea, className = '' }: { ave: Ave; talla?: number; voltea?: boolean; className?: string }) {
  const [caja, mueve] = useAnimate<HTMLButtonElement>(), avisar = useIr((s) => s.avisar);
  return <motion.button ref={caja} className={`cameo ${className}`} aria-label={NOMBRE_AVE[ave]} initial={quieto() ? false : { y: 34, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.22 }}
    onClick={(e) => { e.stopPropagation(); papel(); avisar(NOMBRE_AVE[ave]); if (!quieto()) void mueve(caja.current.firstElementChild!, { y: [0, -26, 0, -9, 0], rotate: [0, -9, 0, 4, 0] }, { duration: 0.62, ease: 'easeOut' }); }}><span className="brinca"><Pajaro ave={ave} talla={talla} className={voltea ? 'voltea' : ''} /></span></motion.button>;
}
/** El pelícano que trae las novedades. */
export const Volando = ({ talla = 74 }: { talla?: number }) => <span className="ave volando" style={{ '--a': `${talla}px` } as CSSProperties} aria-hidden="true"><Dibujo p={VUELO[0]} className="ala0" /><Dibujo p={VUELO[1]} className="ala1" /></span>;
