/** Las estampas las inventa cada quien: un dibujo con el dedo, un emoji o puras palabras. Dicen algo que las estrellas no. */
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { COLOR, semilla } from '../lib/figuras';
import { useApp } from '../lib/guardado';
import { useIr } from '../lib/ir';
import type { Estampa } from '../lib/rubrica';
import { papel, pegar } from '../lib/sonido';
import { trazar, type P } from '../lib/trazo';
import { Cartel } from './Papel';

const gira = (id: string) => `${(semilla(id) % 13) - 6}deg`;
export function Sello({ e, talla = 44, texto, className = '' }: { e: Estampa; talla?: number; /** También con lo que quiere decir. */ texto?: boolean; className?: string }) {
  const signo = e.trazo || e.signo, color = COLOR[e.color] ?? COLOR.azul;
  return <span className={`sello ${texto && signo ? 'con' : ''} ${className}`} style={{ '--s': `${talla}px`, '--c': color, '--g': gira(e.id) } as CSSProperties} role="img" aria-label={e.texto || 'Estampa'}>
    {signo && <span className="troquel">{e.trazo ? <svg viewBox="-9 -9 118 118" aria-hidden="true"><path d={e.trazo} /></svg> : <span aria-hidden="true">{e.signo}</span>}</span>}
    {(texto || !signo) && e.texto && <span className="dice" aria-hidden="true">{e.texto}</span>}</span>;
}
export const useEstampas = (ids?: string[]) => { const todas = useApp((e) => e.estampas); return ids ? ids.flatMap((id) => todas.find((e) => e.id === id) ?? []) : todas; };
export const Pegadas = ({ ids, talla, texto, de }: { ids: string[]; talla?: number; texto?: boolean; de?: Estampa[] }) => { const mias = useEstampas(ids), l = de ? ids.flatMap((id) => de.find((e) => e.id === id) ?? []) : mias; return l.length ? <span className="pegadas">{l.map((e) => <Sello key={e.id} e={e} talla={talla} texto={texto} />)}</span> : null; };

/** La planilla: tocar una la pega o la despega. */
export function Planilla({ puestas, cambiar }: { puestas: string[]; cambiar: (ids: string[]) => void }) {
  const todas = useEstampas(), abrir = useIr((s) => s.abrir), ahora = useRef(puestas); ahora.current = puestas;
  return <div className="planilla"><button className="nueva" onClick={() => abrir({ t: 'estampa', hecha: (id) => cambiar([...ahora.current, id]) })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg><span>{todas.length ? 'Otra' : 'Hacer una'}</span></button>
    {todas.map((e) => { const ya = puestas.includes(e.id); return <motion.button key={e.id} className="estampa" aria-pressed={ya} whileTap={{ scale: 0.9 }} onClick={() => { if (ya) papel(); else pegar(puestas.length); cambiar(ya ? puestas.filter((x) => x !== e.id) : [...puestas, e.id]); }}><Sello e={e} talla={50} texto /></motion.button>; })}</div>;
}

const LAPIZ = ['azul', 'rojo', 'verde', 'ocre', 'negro'];
export function Taller({ id, hecha }: { id?: string; hecha?: (id: string) => void }) {
  const { estampas, visitas, poner } = useApp(), { cerrar } = useIr(), era = estampas.find((e) => e.id === id), [modo, ponModo] = useState<'dedo' | 'emoji'>(era?.signo ? 'emoji' : 'dedo'), [trazo, ponTrazo] = useState(era?.trazo ?? ''), [antes, ponAntes] = useState<string[]>([]), [signo, ponSigno] = useState(era?.signo ?? ''), [texto, ponTexto] = useState(era?.texto ?? ''), [color, ponColor] = useState(era?.color ?? 'azul'), [seguro, ponSeguro] = useState(false);
  const va = useRef<P[]>([]), [viva, ponViva] = useState(''), hoja = useRef<SVGSVGElement>(null), emoji = useRef<HTMLInputElement>(null);
  const punto = (e: PointerEvent): P => { const r = hoja.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 118 - 9, ((e.clientY - r.top) / r.height) * 118 - 9]; };
  const suelta = () => { if (!va.current.length) return; ponAntes([...antes, trazo]); ponTrazo(trazo + trazar([va.current])); va.current = []; ponViva(''); };
  const lista = modo === 'dedo' ? !!trazo || !!texto.trim() : !!signo || !!texto.trim(), usos = visitas.filter((v) => v.estampas?.includes(id ?? '')).length;
  const guardar = () => { const e: Estampa = { id: id ?? `e-${crypto.randomUUID().slice(0, 8)}`, texto: texto.trim().slice(0, 40), color, ...(modo === 'dedo' ? trazo && { trazo } : signo && { signo }) }; poner({ estampas: era ? estampas.map((x) => (x.id === id ? e : x)) : [e, ...estampas] }); pegar(3); cerrar(); hecha?.(e.id); };
  return <form className="taller" onSubmit={(e) => { e.preventDefault(); if (lista) guardar(); }}><Cartel color={COLOR[color]}>{era ? 'Tu estampa' : 'Tu propia estampa'}</Cartel>
    <div className="mesa" style={{ '--c': COLOR[color] } as CSSProperties}>
      {modo === 'dedo' ? <svg ref={hoja} viewBox="-9 -9 118 118" role="img" aria-label="Dibuja aquí con el dedo" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); va.current = [punto(e)]; ponViva(trazar([va.current])); }} onPointerMove={(e) => { if (!va.current.length) return; const p = punto(e), u = va.current.at(-1)!; if (Math.hypot(p[0] - u[0], p[1] - u[1]) < 1.4) return; va.current.push(p); ponViva(trazar([va.current], 0.5)); }} onPointerUp={suelta} onPointerCancel={suelta}><path d={trazo + viva} /></svg>
        : <button type="button" className="emoji" onClick={() => emoji.current?.focus()} aria-label="Elegir un emoji">{signo}</button>}
      <AnimatePresence>{modo === 'dedo' && !trazo && !viva && <motion.p exit={{ opacity: 0 }}>Dibújala con el dedo</motion.p>}{modo === 'emoji' && !signo && <motion.p exit={{ opacity: 0 }}>Escribe un emoji abajo</motion.p>}</AnimatePresence>
      {modo === 'dedo' && antes.length > 0 && <button type="button" className="enlace deshace" onClick={() => { papel(); ponTrazo(antes.at(-1)!); ponAntes(antes.slice(0, -1)); }}>Deshacer</button>}
    </div>
    <div className="plumones"><div className="colores" role="group" aria-label="Color">{LAPIZ.map((k) => <button type="button" key={k} aria-pressed={color === k} aria-label={k} style={{ background: COLOR[k] }} onClick={() => { papel(); ponColor(k); }} />)}</div><button type="button" className="enlace" onClick={() => { ponModo(modo === 'dedo' ? 'emoji' : 'dedo'); if (modo === 'dedo') setTimeout(() => emoji.current?.focus()); }}>{modo === 'dedo' ? 'Usar emoji' : 'Dibujarla'}</button></div>
    {modo === 'emoji' && <label>Emoji<input ref={emoji} value={signo} onChange={(e) => { const l = [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(e.target.value)].map((x) => x.segment).filter((x) => x.trim()); ponSigno(l.at(-1) ?? ''); }} autoCapitalize="off" autoComplete="off" /></label>}
    <label>¿Qué quiere decir?<input value={texto} onChange={(e) => ponTexto(e.target.value)} maxLength={40} placeholder="Como tú lo dirías" enterKeyHint="done" /></label>
    <div className="abajo"><button className="boton" disabled={!lista}>{era ? 'Guardar' : hecha ? 'Pegarla' : 'Guardarla'}</button></div>
    {era && <button type="button" className="enlace pie peligro" onClick={() => { if (!seguro) return ponSeguro(true); poner({ estampas: estampas.filter((x) => x.id !== id), visitas: visitas.map((v) => (v.estampas?.includes(id!) ? { ...v, estampas: v.estampas.filter((x) => x !== id) } : v)) }); papel(); cerrar(); }}>{seguro ? `¿Seguro?${usos ? ` Se quita de ${usos} ${usos === 1 ? 'visita' : 'visitas'}.` : ''} Toca otra vez` : 'Tirar esta estampa'}</button>}
  </form>;
}
