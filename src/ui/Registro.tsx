import { motion } from 'motion/react';
import { useState } from 'react';
import { COLOR } from '../lib/figuras';
import { useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import type { Visita } from '../lib/rubrica';
import { RESORTE } from '../lib/vuelo';
import { aveDe, Cameo } from './Aves';
import { useVivos } from './Cafes';
import { Sello } from './Estampas';
import { Visitada } from './Ficha';
import { Cartel, Poster, Rayada } from './Papel';
import { Podio, Renglon } from './Podio';

/** Los que entraron solo con estrellas, uno tras otro. */
export const useCola = () => { const visitas = useApp((e) => e.visitas), abrir = useIr((s) => s.abrir), l = visitas.filter((v) => v.directa != null && !visitas.some((x) => x.cafe === v.cafe && x.directa == null)); return { cuantos: l.length, empezar: () => abrir({ t: 'calificar', id: l[0].cafe, visita: l[0].id, cero: true, cola: l.slice(1).map((v) => v.id) }) }; };

export function Registro() {
  const visitas = useApp((e) => e.visitas), estampas = useApp((e) => e.estampas), cafes = useCafes(), abrir = useIr((s) => s.abrir), de = new Map(cafes.map((c) => [c.id, c])), meses = new Map<string, Visita[]>(); for (const v of visitas) { if (!v.fecha) continue; const k = v.fecha.slice(0, 7); meses.set(k, [...(meses.get(k) ?? []), v]); }
  const este = String(new Date().getFullYear()), colores = [COLOR.verde, COLOR.rojo, COLOR.azul], [lado, pon] = useState<'lista' | 'diario'>('lista'), [solo, ponSolo] = useState(''), { vivos, resumen } = useVivos(), cola = useCola();
  const todos = vivos.filter((c) => resumen.has(c.id)).map((c) => ({ c, ...resumen.get(c.id)! })).sort((a, b) => b.total - a.total || b.ultima.localeCompare(a.ultima)), usadas = estampas.filter((e) => todos.some((x) => x.estampas.includes(e.id))), filtro = usadas.find((e) => e.id === solo), lista = filtro ? todos.filter((x) => x.estampas.includes(filtro.id)) : todos, top = lista.length >= 3 ? 3 : 1;
  const lados = <div className="lados dos" role="tablist" aria-label="Cómo verlo">{([['lista', 'Lista'], ['diario', 'Diario']] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={lado === k} onClick={() => pon(k)}>{t}{lado === k && <motion.i layoutId="modo" transition={RESORTE} />}</button>)}</div>, ver = (c: { id: string }) => abrir({ t: 'cafe', id: c.id });
  if (!visitas.length) return <div className="pantalla"><Poster color={COLOR.verde} semilla={5} ave={<Cameo ave={aveDe(2)} />}><Cartel color="#fff" max={148}>El registro</Cartel></Poster><div className="vacio"><Rayada figura="taza" nivel={0.4} color={COLOR.verde} /><p>Cada visita queda aquí con su fecha, su foto y sus estampas.</p><button className="boton" onClick={() => abrir({ t: 'baraja' })}>Decir cuáles conocemos</button><button className="enlace" onClick={() => abrir({ t: 'pegar' })}>Ya tengo una lista en Notas</button></div></div>;
  if (lado === 'lista') return <div className="pantalla registro"><Poster color={COLOR.verde} semilla={5} ave={<Cameo ave={aveDe(2)} />}><Cartel key={solo} color="#fff" max={148}>{filtro ? `${lista.length} de ${todos.length}` : `Llevamos ${todos.length}`}</Cartel></Poster>{lados}
    {cola.cuantos > 0 && <button className="postit pendiente" onClick={cola.empezar}><strong>{cola.cuantos === 1 ? 'A uno le falta su calificación' : `A ${cola.cuantos} les falta su calificación`}</strong><span>Son cuatro deslizadas por café. Empezar →</span></button>}
    {usadas.length > 0 && <div className="planilla filtra" role="group" aria-label="Ver por estampa">{usadas.map((e) => <button key={e.id} className="estampa" aria-pressed={solo === e.id} onClick={() => ponSolo(solo === e.id ? '' : e.id)}><Sello e={e} talla={46} texto /></button>)}</div>}
    <Podio l={lista.slice(0, top)} abrir={ver} /><ol className="ranking" start={top + 1}>{lista.slice(top).map((p, i) => <motion.li key={p.c.id} data-cafe={p.c.id} layout="position" transition={RESORTE}><Renglon n={i + top + 1} p={p} abrir={ver} /></motion.li>)}</ol>
    <button className="boton ancho" onClick={() => abrir({ t: 'compartir' })}>Subir la lista a Instagram</button><div className="par juntos"><button className="enlace" onClick={() => abrir({ t: 'baraja' })}>Agregar más que conocemos</button><button className="enlace" onClick={() => abrir({ t: 'pegar' })}>Pegar de Notas</button></div></div>;
  return <div className="pantalla registro"><Poster color={colores[Number([...meses.keys()][0]?.slice(5) ?? 0) % 3]} semilla={8} ave={<Cameo ave={aveDe(4)} />}><Cartel color="#fff" max={148}>El diario</Cartel></Poster>{lados}{!meses.size && <div className="vacio"><p>La lista que pegaste no trae fechas. Aquí salen las visitas que califiquen desde hoy.</p></div>}{[...meses].map(([m, vs]) => <section key={m} className="mes"><h2 style={{ color: colores[Number(m.slice(5)) % 3] }}>{new Date(`${m}-15T12:00`).toLocaleDateString('es-MX', { month: 'long' }) + (m.startsWith(este) ? '' : ` ${m.slice(0, 4)}`)}</h2><p className="de">{vs.length === 1 ? 'Una visita' : `${vs.length} visitas`}</p>
    {vs.map((v) => { const c = de.get(v.cafe); return c && <Visitada key={v.id} v={v} c={c} conNombre />; })}</section>)}</div>;
}
