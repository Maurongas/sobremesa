/** La foto que tocas es la misma que se abre: sale volando de su lugar y regresa ahí al cerrar. */
import { animate, useIsPresent } from 'motion/react';
import { useLayoutEffect, type RefObject } from 'react';

export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const RESORTE = { type: 'spring', stiffness: 340, damping: 34, mass: 0.9 } as const;

/** Dónde está la foto de ese café en la pantalla de atrás, si es que se ve. */
export const origen = (id: string, yo?: Element | null) => {
  const capa = [...document.querySelectorAll('.hoja')].filter((h) => h !== yo).at(-1) ?? document.querySelector('.fondo'); if (!capa || quieto()) return;
  for (const f of capa.querySelectorAll(`[data-cafe="${CSS.escape(id)}"] .foto`)) { const r = f.getBoundingClientRect(); if (r.width > 20 && r.bottom > 40 && r.top < innerHeight - 90) return r; }
};
export const useVuelo = (ref: RefObject<HTMLElement | null>, id: string) => {
  const esta = useIsPresent();
  const lleva = (r: DOMRect) => { const a = ref.current!.getBoundingClientRect(); return { x: r.left + r.width / 2 - a.left - a.width / 2, y: r.top + r.height / 2 - a.top - a.height / 2, scale: r.width / a.width }; };
  useLayoutEffect(() => { const el = ref.current, r = el && origen(id, el.closest('.hoja')); if (!r) return; const d = lleva(r), a = animate(el, { x: [d.x, 0], y: [d.y, 0], scale: [d.scale, 1] }, RESORTE); return () => { a.stop(); el.style.transform = ''; }; }, []);
  useLayoutEffect(() => { const el = ref.current, r = !esta && el && origen(id, el.closest('.hoja')); if (r) animate(el, lleva(r), { duration: 0.3, ease: [0.32, 0.72, 0, 1] }); }, [esta]);
};
