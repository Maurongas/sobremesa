import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { acomodar, imagen, type Cafe } from '../lib/datos';
import { COLOR, FIGURAS, semilla, tintaDe, TINTAS } from '../lib/figuras';
import { useApp, useFoto } from '../lib/guardado';
import { Rayada } from './Papel';

const malas = new Set<string>();
/** La cara de un café: la foto que ustedes tomaron, si no la de su página, y si no un recorte de cartón.
 *  Los que faltan salen impresos a una tinta; al visitarlos toman todos sus colores. */
export function Foto({ cafe, px = 360, color, className = '', visita, prisa, letrero }: { cafe: Cafe; px?: number; color?: boolean; className?: string; visita?: string; prisa?: boolean; /** Lleva el nombre encima, abajo: el logo se sube para que no lo tape. */ letrero?: boolean }) {
  const visitas = useApp((e) => e.visitas), mia = visita ?? visitas.find((v) => v.cafe === cafe.id && v.foto)?.id, propia = useFoto(mia), suya = imagen(cafe, px), [mala, pon] = useState(!!suya && malas.has(suya)), s = useMemo(() => semilla(cafe.id), [cafe.id]);
  useEffect(() => pon(!!suya && malas.has(suya)), [suya]); const src = propia ?? (mala ? undefined : suya);
  const l = !propia && src && cafe.fondo && cafe.caja ? acomodar(cafe.caja, 100, 100, letrero) : undefined;
  return <span style={{ '--t': tintaDe(cafe.id), ...(l && { background: cafe.fondo }) } as CSSProperties} className={`foto ${src || mia ? (color ? '' : 'riso') : 'recorte'} ${propia ? 'propia' : ''} ${className}`}>
    {src ? <img key={src} src={src} alt="" style={l ? { position: 'absolute', width: `${l.lado}%`, height: `${l.lado}%`, maxWidth: 'none', clipPath: 'inset(1.8%)', left: `${l.x}%`, top: `${l.y}%` } : undefined} crossOrigin={!propia && src.includes('graph.facebook.com') ? 'anonymous' : undefined} loading={prisa ? 'eager' : 'lazy'} decoding="async" ref={(i) => { if (i?.complete && i.naturalWidth) i.classList.add('ya'); }} onLoad={(e) => e.currentTarget.classList.add('ya')} draggable={false} onError={() => { if (!propia && suya) { malas.add(suya); pon(true); } }} /> : mia && !propia ? null : <Rayada figura={FIGURAS[s % FIGURAS.length]} color={color ? TINTAS[((s >> 4) + 1) % 4] : COLOR.negro} nivel={0.55 + ((s >> 6) % 5) / 10} quieta />}
  </span>;
}
