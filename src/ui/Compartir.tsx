import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { ALTO, dibujarPerfil, dibujarVisita, enJpg, ESTILOS, lasFotos, losCafes, mandar, miPerfil, type Estilo, type Formato } from '../lib/compartir';
import { COLOR } from '../lib/figuras';
import { useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { papel, pegar } from '../lib/sonido';
import { RESORTE } from '../lib/vuelo';
import { useVivos } from './Cafes';
import { Cartel } from './Papel';

/** Se desliza entre los diseños, se elige historia o publicación, y sale por el menú donde está Instagram. */
export function Compartir({ visita }: { visita?: string }) {
  const v = useApp((e) => e.visitas.find((x) => x.id === visita)), nombre = useApp((e) => e.nombre), poner = useApp((e) => e.poner), c = useCafes().find((x) => x.id === v?.cafe), { vivos } = useVivos(), { avisar } = useIr();
  const estilos: Estilo[] = visita ? ['cartel', 'pelicula', 'collage'] : ['lista', 'fotos'], [f, ponF] = useState<Formato>('historia'), [i, ponI] = useState(0), [hechas, ponHechas] = useState<Record<string, { b: Blob; u: string }>>({}), [pide, ponPide] = useState(!visita && !nombre.trim()), [t, ponT] = useState(''), tira = useRef<HTMLDivElement>(null), clave = (e: Estilo) => `${e}-${f}`, esta = hechas[clave(estilos[i])];
  useEffect(() => { if (pide) return; let vivo = true; void (async () => { for (const e of estilos) { const k = clave(e); if (hechas[k]) continue; try { const b = await enJpg(v && c ? await dibujarVisita(e, v, c, f) : await dibujarPerfil(e, miPerfil(), vivos.length, losCafes(), lasFotos(), f)); if (!vivo) return; ponHechas((h) => ({ ...h, [k]: { b, u: URL.createObjectURL(b) } })); } catch { if (vivo) avisar('No se pudo dibujar. Cierra y vuelve a intentar.'); } } })(); return () => { vivo = false; }; }, [f, pide]);
  if (pide) return <form className="formulario" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; poner({ nombre: t.trim() }); ponPide(false); }}><Cartel color={COLOR.azul}>¿De quién son?</Cartel><label>Nombre<input autoFocus value={t} onChange={(e) => ponT(e.target.value)} maxLength={24} placeholder="Como quieras que salga en la historia" /></label><div className="abajo"><button className="boton" disabled={!t.trim()}>Ver mi historia</button></div></form>;
  const subir = async () => { if (!esta) return; pegar(3); if ((await mandar(esta.b, `sobremesa-${estilos[i]}-${f}`)) === 'bajado') avisar('Se descargó la imagen. Súbela desde Instagram.'); };
  return <div className="compartir">
    <div className="lados dos" role="tablist" aria-label="Formato">{([['historia', 'Historia'], ['publicacion', 'Publicación']] as const).map(([k, x]) => <button key={k} role="tab" aria-selected={f === k} onClick={() => { papel(); ponF(k); }}>{x}{f === k && <motion.i layoutId="formato" transition={RESORTE} />}</button>)}</div>
    <div ref={tira} tabIndex={0} role="group" aria-label="Diseños" className={`disenos ${f}`} onScroll={(e) => { const w = e.currentTarget.firstElementChild!.getBoundingClientRect().width + 14; ponI(Math.max(0, Math.min(estilos.length - 1, Math.round(e.currentTarget.scrollLeft / w)))); }}>{estilos.map((e, n) => { const h = hechas[clave(e)]; return <motion.figure key={e} animate={{ scale: n === i ? 1 : 0.92, opacity: n === i ? 1 : 0.6 }} transition={RESORTE} style={{ aspectRatio: `1080 / ${ALTO[f]}` }}><AnimatePresence mode="popLayout">{h ? <motion.img key={h.u} src={h.u} alt={`Diseño ${ESTILOS[e]}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} /> : <motion.span key="va" exit={{ opacity: 0 }}>Dibujando…</motion.span>}</AnimatePresence></motion.figure>; })}</div>
    <div className="cuales" role="group" aria-label="Diseño">{estilos.map((e, n) => <button key={e} aria-pressed={n === i} onClick={() => tira.current?.children[n].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })}>{ESTILOS[e]}</button>)}</div>
    <div className="abajo"><button className="boton" disabled={!esta} onClick={() => void subir()}>Subir a Instagram</button></div>
    <p className="nota-datos">Elige Instagram en el menú, y ahí {f === 'historia' ? 'Historia' : 'Publicación'}.</p>
  </div>;
}
