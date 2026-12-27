import { motion } from 'motion/react';
import { useState } from 'react';
import { COLOR, semilla } from '../lib/figuras';
import { useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { estrellas, type Visita } from '../lib/rubrica';
import { RESORTE } from '../lib/vuelo';
import { useVivos } from './Cafes';
import { Visitada } from './Ficha';
import { Cartel, Estrellas, Olas, Rayada } from './Papel';

export function Registro() {
  const visitas = useApp((e) => e.visitas), cafes = useCafes(), abrir = useIr((s) => s.abrir), de = new Map(cafes.map((c) => [c.id, c])), meses = new Map<string, Visita[]>(); for (const v of visitas) { if (!v.fecha) continue; const k = v.fecha.slice(0, 7); meses.set(k, [...(meses.get(k) ?? []), v]); }
  const este = String(new Date().getFullYear()), colores = [COLOR.verde, COLOR.rojo, COLOR.azul], [lado, pon] = useState<'lista' | 'diario'>('lista'), { vivos, resumen } = useVivos();
  const lista = vivos.filter((c) => resumen.has(c.id)).map((c) => ({ c, r: resumen.get(c.id)! })).sort((a, b) => b.r.total - a.r.total || b.r.ultima.localeCompare(a.r.ultima));
  const lados = <div className="lados dos" role="tablist" aria-label="Cómo verlo">{([['lista', 'Lista'], ['diario', 'Diario']] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={lado === k} onClick={() => pon(k)}>{t}{lado === k && <motion.i layoutId="modo" transition={RESORTE} />}</button>)}</div>;
  if (!visitas.length) return <div className="pantalla"><header><Cartel color={COLOR.verde} max={148}>El registro</Cartel><Olas color={COLOR.verde} /></header><div className="vacio"><Rayada figura="taza" nivel={0.4} color={COLOR.verde} /><p>Cada visita queda aquí con su fecha, su foto y su nota.</p><button className="boton" onClick={() => abrir({ t: 'calificar' })}>Calificar un café</button><button className="enlace" onClick={() => abrir({ t: 'pegar' })}>Ya tengo una lista en Notas</button></div></div>;
  if (lado === 'lista') return <div className="pantalla registro"><header><Cartel color={COLOR.verde} max={148}>{`Llevamos ${lista.length}`}</Cartel><Olas color={COLOR.verde} /></header>{lados}
    <ol className="ranking">{lista.map(({ c, r }, i) => <motion.li key={c.id} layout="position" initial={i < 14 ? { opacity: 0, x: -18 } : false} animate={{ opacity: 1, x: 0 }} transition={{ ...RESORTE, delay: 0.16 * (1 - 1 / (1 + i * 0.22)) }}><button onClick={() => abrir({ t: 'cafe', id: c.id })}><b>{i + 1}</b><strong>{c.nombre}</strong><Estrellas valor={estrellas(r.total)} talla={21} semilla={semilla(c.id) % 50} extra={r.total > 100} /></button></motion.li>)}</ol>
    <button className="boton ancho" onClick={() => abrir({ t: 'compartir' })}>Subir la lista a Instagram</button><button className="enlace pie" onClick={() => abrir({ t: 'pegar' })}>Pegar más de Notas</button></div>;
  return <div className="pantalla registro">{lados}{!meses.size && <div className="vacio"><p>La lista que pegaste no trae fechas. Aquí salen las visitas que califiquen desde hoy.</p></div>}{[...meses].map(([m, vs], i) => <section key={m}><header><Cartel como={i ? 'h2' : 'h1'} color={colores[Number(m.slice(5)) % 3]} max={i ? 104 : 148}>{new Date(`${m}-15T12:00`).toLocaleDateString('es-MX', { month: 'long' }) + (m.startsWith(este) ? '' : ` ${m.slice(0, 4)}`)}</Cartel>{!i && <Olas color={colores[Number(m.slice(5)) % 3]} />}<p className="de">{vs.length === 1 ? 'Una visita' : `${vs.length} visitas`}</p></header>
    {vs.map((v) => { const c = de.get(v.cafe); return c && <Visitada key={v.id} v={v} c={c} conNombre />; })}</section>)}</div>;
}
