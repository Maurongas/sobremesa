import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { AVES, NOMBRE_AVE } from '../lib/aves';
import { ALTO, dibujarPerfil, dibujarVisita, enJpg, ESTILOS, lasFotos, losCafes, mandar, miPerfil, PAPEL_DE, PAPELES, type Estilo, type Formato } from '../lib/compartir';
import { COLOR } from '../lib/figuras';
import { leerFoto, useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { papel, pegar } from '../lib/sonido';
import { RESORTE } from '../lib/vuelo';
import { Pajaro } from './Aves';
import { useVivos } from './Cafes';
import { useEstampas } from './Estampas';
import { Cartel } from './Papel';

type Cajon = 'papel' | 'ave' | 'estampas' | 'frase' | 'foto';
const NOMBRES: Record<Cajon, string> = { papel: 'Papel', ave: 'Ave', estampas: 'Estampas', frase: 'Frase', foto: 'Foto' };
/** El mismo diseño en dos rectángulos: el alto es historia y el más bajo es publicación. Lo demás lo decide cada quien. */
export function Compartir({ visita }: { visita?: string }) {
  const v = useApp((e) => e.visitas.find((x) => x.id === visita)), { nombre, look, poner, cara, frase: mia } = useApp(), c = useCafes().find((x) => x.id === v?.cafe), { vivos } = useVivos(), { avisar } = useIr(), todas = useEstampas(), suyas = v ? todas.filter((e) => v.estampas?.includes(e.id)) : todas;
  const estilos: Estilo[] = visita ? ['cartel', 'pelicula', 'collage'] : ['lista', 'fotos'], [f, ponF] = useState<Formato>('historia'), [i, ponI] = useState(0), [, pinta] = useState(0), [frase, ponFrase] = useState(visita ? '' : mia), [cajon, ponCajon] = useState<Cajon>('papel'), [pide, ponPide] = useState(!visita && !nombre.trim()), [t, ponT] = useState('');
  const tira = useRef<HTMLDivElement>(null), hechas = useRef(new Map<string, { b: Blob; u: string }>()), ultima = useRef(new Map<string, string>()), clave = (e: Estilo) => JSON.stringify([e, f, look, frase.trim(), suyas.map((x) => x.id)]), esta = hechas.current.get(clave(estilos[i])), cajones: Cajon[] = ['papel', 'ave', ...(suyas.length ? ['estampas' as const] : []), 'frase', ...(!visita && cara ? ['foto' as const] : [])];
  useEffect(() => { if (pide) return; let vivo = true; const r = setTimeout(async () => { for (const e of [estilos[i], ...estilos.filter((_, n) => n !== i)]) { const k = clave(e); if (!hechas.current.has(k)) try { const como = { papel: look.color || PAPEL_DE[e], ave: look.ave || undefined, estampas: look.estampas ? suyas : [], frase: frase.trim() || undefined }, b = await enJpg(v && c ? await dibujarVisita(e, v, c, f, como) : await dibujarPerfil(e, miPerfil(), vivos.length, losCafes(), lasFotos(), f, como, cara && look.foto ? await leerFoto('yo') : undefined)); if (!vivo) return; hechas.current.set(k, { b, u: URL.createObjectURL(b) }); } catch { if (vivo) avisar('No se pudo dibujar. Cierra y vuelve a intentar.'); return; } ultima.current.set(`${e}${f}`, hechas.current.get(k)!.u); pinta((n) => n + 1); } }, hechas.current.size ? 160 : 0); return () => { vivo = false; clearTimeout(r); }; }, [f, look, frase, pide]);
  useEffect(() => () => hechas.current.forEach((h) => URL.revokeObjectURL(h.u)), []);
  if (pide) return <form className="formulario" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; poner({ nombre: t.trim() }); ponPide(false); }}><Cartel color={COLOR.azul}>¿De quién son?</Cartel><label>Nombre<input autoFocus value={t} onChange={(e) => ponT(e.target.value)} maxLength={24} placeholder="Como quieras que salga en la historia" /></label><div className="abajo"><button className="boton" disabled={!t.trim()}>Ver mi historia</button></div></form>;
  const subir = async () => { if (!esta) return; pegar(3); if ((await mandar(esta.b, `sobremesa-${estilos[i]}-${f}`)) === 'bajado') avisar('Se descargó la imagen. Súbela desde Instagram.'); }, cambia = (x: Partial<typeof look>) => { papel(); poner({ look: { ...look, ...x } }); };
  return <div className="compartir">
    <div className="formatos" role="tablist" aria-label="Formato">{([['historia', 'Historia'], ['publicacion', 'Publicación']] as const).map(([k, x]) => <button key={k} role="tab" aria-selected={f === k} onClick={() => { papel(); ponF(k); }}><i className={k} aria-hidden="true" />{x}</button>)}</div>
    <div ref={tira} tabIndex={0} role="group" aria-label="Diseños" className="disenos" onScroll={(e) => { const w = e.currentTarget.firstElementChild!.getBoundingClientRect().width + 14; ponI(Math.max(0, Math.min(estilos.length - 1, Math.round(e.currentTarget.scrollLeft / w)))); }}>{estilos.map((e, n) => { const u = hechas.current.get(clave(e))?.u ?? ultima.current.get(`${e}${f}`); return <motion.figure key={e} animate={{ scale: n === i ? 1 : 0.92, opacity: n === i ? 1 : 0.6 }} transition={RESORTE} style={{ aspectRatio: `1080 / ${ALTO[f]}` }}><AnimatePresence initial={false}>{u ? <motion.img key={u} src={u} alt={`Diseño ${ESTILOS[e]}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.12 } }} transition={{ duration: 0.2 }} /> : <motion.span key="va" exit={{ opacity: 0 }}>Dibujando…</motion.span>}</AnimatePresence></motion.figure>; })}</div>
    <div className="cuales" role="group" aria-label="Diseño">{estilos.map((e, n) => <button key={e} aria-pressed={n === i} onClick={() => tira.current?.children[n].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })}>{ESTILOS[e]}</button>)}</div>
    <div className="cajones"><div className="lados" role="tablist" aria-label="Personalizar">{cajones.map((k) => <button key={k} role="tab" aria-selected={cajon === k} onClick={() => ponCajon(k)}>{NOMBRES[k]}{cajon === k && <motion.i layoutId="cajon" transition={RESORTE} />}</button>)}</div>
      <div className="cajon">{cajon === 'papel' ? <div className="colores">{Object.entries(PAPELES).map(([k, x]) => { const puesto = (look.color || PAPEL_DE[estilos[i]]) === k; return <button key={k} aria-label={k} aria-pressed={puesto} className={k} style={{ background: x === 'carton' ? '#c79d6c url(./carton.webp)' : x }} onClick={() => cambia({ color: k })} />; })}</div>
        : cajon === 'ave' ? <div className="aves">{AVES.map((a) => <button key={a} aria-label={NOMBRE_AVE[a]} aria-pressed={look.ave === a} onClick={() => cambia({ ave: look.ave === a ? '' : a })}><Pajaro ave={a} talla={44} /></button>)}</div>
        : cajon === 'frase' ? <input value={frase} onChange={(e) => ponFrase(e.target.value)} maxLength={42} placeholder="Algo que quieras decir" aria-label="Frase" enterKeyHint="done" />
        : <div className="tiras raras">{([[true, cajon === 'foto' ? 'Con mi foto' : 'Con estampas'], [false, cajon === 'foto' ? 'Sin foto' : 'Sin estampas']] as const).map(([x, d]) => <button key={d} className="tirita" aria-pressed={look[cajon] === x} onClick={() => cambia({ [cajon]: x })}>{d}</button>)}</div>}</div></div>
    <div className="abajo"><button className="boton" disabled={!esta} onClick={() => void subir()}>Subir a Instagram</button></div>
    <p className="nota-datos">Elige Instagram en el menú, y ahí {f === 'historia' ? 'Historia' : 'Publicación'}.</p>
  </div>;
}
