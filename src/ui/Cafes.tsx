import { motion } from 'motion/react';
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { cafeDeHoy, esNuevo, lejos, metros, plano, porConfirmar, ZONAS, type Cafe } from '../lib/datos';
import { COLOR, semilla } from '../lib/figuras';
import { useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { estrellas, resumir, type Resumen, type Visita } from '../lib/rubrica';
import { RESORTE } from '../lib/vuelo';
import { Foto } from './Foto';
import { Cartel, Estrellas, Olas, Sub } from './Papel';

/** En enteros, para que dos cafés igual de confirmados sí empaten. */
const peso = (c: Cafe) => Math.round((c.seguro ?? 1) * 20) + (c.foto ? 6 : 0);
type Lado = 'por' | 'fui' | 'quiero';
export const agrupar = (vs: Visita[]) => { const m = new Map<string, Visita[]>(); for (const v of vs) m.set(v.cafe, [...(m.get(v.cafe) ?? []), v]); return new Map([...m].map(([id, l]) => [id, resumir(l)!])); };
export const useVivos = () => { const cafes = useCafes(), visitas = useApp((e) => e.visitas), ocultos = useApp((e) => e.ocultos); return useMemo(() => { const r = agrupar(visitas); return { resumen: r, vivos: cafes.filter((c) => r.has(c.id) || (!ocultos[c.id] && !c.fuera)) }; }, [cafes.length, cafes[0], visitas, ocultos]); };

export function Cafes() {
  const { vivos, resumen } = useVivos(), { quiero, aqui, primera, lista, falla, ubicar, actualizar } = useApp(), abrir = useIr((s) => s.abrir), avisar = useIr((s) => s.avisar);
  const [lado, ponLado] = useState<Lado>('por'), [busca, ponBusca] = useState(''), [zona, ponZona] = useState(''), [orden, ponOrden] = useState(''), q = useDeferredValue(plano(busca));
  const por = vivos.filter((c) => !resumen.has(c.id)), fui = vivos.filter((c) => resumen.has(c.id)), quieren = vivos.filter((c) => quiero.includes(c.id)), base = { por, fui, quiero: quieren }[lado];
  const ordenes: [string, string][] = lado === 'fui' ? [['mejor', 'Mejores primero'], ['reciente', 'Recientes'], ['cerca', 'Cerca de mí'], ['az', 'A a la Z']] : [['conocido', 'Más confirmados'], ['cerca', 'Cerca de mí'], ['nuevo', 'Nuevos primero'], ['az', 'A a la Z']], va = ordenes.some(([k]) => k === orden) ? orden : ordenes[0][0];
  const vistos = useMemo(() => {
    const l = base.filter((c) => (!zona || c.zona === zona) && (!q || plano(`${c.nombre} ${c.dir ?? ''} ${c.zona}`).includes(q))), az = (a: Cafe, b: Cafe) => a.nombre.localeCompare(b.nombre, 'es');
    const f: Record<string, (a: Cafe, b: Cafe) => number> = { az, mejor: (a, b) => resumen.get(b.id)!.total - resumen.get(a.id)!.total || az(a, b), reciente: (a, b) => resumen.get(b.id)!.ultima.localeCompare(resumen.get(a.id)!.ultima), cerca: (a, b) => (aqui ? metros(aqui, a) - metros(aqui, b) : az(a, b)), nuevo: (a, b) => (b.desde ?? '').localeCompare(a.desde ?? '') || az(a, b), conocido: (a, b) => peso(b) - peso(a) || semilla(a.id) - semilla(b.id) };
    return l.sort(f[va]);
  }, [vivos, resumen, lado, zona, q, va, aqui, quiero]);
  const [cuantas, ponCuantas] = useState(36), fondo = useRef<HTMLDivElement>(null); useEffect(() => ponCuantas(36), [lado, zona, q, va]);
  useEffect(() => { if (!fondo.current) return; const o = new IntersectionObserver((x) => x[0].isIntersecting && ponCuantas((n) => n + 60), { rootMargin: '900px' }); o.observe(fondo.current); return () => o.disconnect(); }, [cuantas, vistos]);
  const cambiarOrden = async (o: string) => { if (o === 'cerca' && !aqui && !(await ubicar())) return avisar('Para ordenar por cercanía, permite la ubicación en Ajustes de tu iPhone.'); ponOrden(o); };
  const titulo = { por: por.length ? `Nos faltan ${por.length}` : 'No falta ninguno', fui: fui.length ? `Llevamos ${fui.length}` : 'Todavía ninguno', quiero: quieren.length ? `Queremos ir a ${quieren.length}` : '¿A dónde vamos?' }[lado], deHoy = useMemo(() => cafeDeHoy(lista?.cafes ?? []), [lista]), color = { por: COLOR.rojo, fui: COLOR.verde, quiero: COLOR.azul }[lado];
  return <div className="pantalla cafes">
    <header><Cartel color={color} max={148}>{lista ? titulo : 'Sobremesa'}</Cartel><Olas /></header>
    <div className="lados" role="tablist" aria-label="Qué cafés ver">{([['por', 'Por ir', por.length], ['fui', 'Ya fuimos', fui.length], ['quiero', 'Queremos ir', quieren.length]] as const).map(([k, t, n]) => <button key={k} role="tab" aria-selected={lado === k} onClick={() => ponLado(k)}>{t} <span>{n}</span>{lado === k && <motion.i layoutId="lado" transition={RESORTE} />}</button>)}</div>
    <div className="filtros">
      <input type="search" value={busca} onChange={(e) => ponBusca(e.target.value)} placeholder="Busca un café o una calle" aria-label="Buscar" enterKeyHint="search" />
      <label className="elige"><span className="solo-voz">Zona</span><select value={zona} onChange={(e) => ponZona(e.target.value)}><option value="">Toda Ensenada</option>{ZONAS.map((z) => <option key={z}>{z}</option>)}</select></label>
      <label className="elige"><span className="solo-voz">Orden</span><select value={va} onChange={(e) => void cambiarOrden(e.target.value)}>{ordenes.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    </div>
    {lado === 'por' && vistos.length > 1 && <div className="hoy">{deHoy && !q && !zona && <button className="dehoy" data-cafe={deHoy.id} onClick={() => abrir({ t: 'cafe', id: deHoy.id })}><Foto cafe={deHoy} px={200} color prisa /><span><small>Café de hoy</small><strong>{deHoy.nombre}</strong></span></button>}<button className="boton" onClick={() => abrir({ t: 'azar', ids: vistos.map((c) => c.id) })}>Al azar</button></div>}
    {vistos.length > 0 && <ul className="contactos" key={lado}>{vistos.slice(0, cuantas).map((c, i) => <Celda key={c.id} c={c} r={resumen.get(c.id)} d={aqui && va === 'cerca' ? lejos(metros(aqui, c)) : undefined} nuevo={esNuevo(c, primera)} prisa={i < 12} />)}</ul>}{vistos.length > cuantas && <div ref={fondo} className="sigue" />}
    {!vistos.length && <div className="vacio">{!lista ? falla ? <><p>{falla}</p><button className="boton" onClick={() => void actualizar()}>Intentar otra vez</button></> : <p>Buscando los cafés de Ensenada…</p>
      : busca || zona ? <><p>No hay ninguno así{zona ? ` en ${zona}` : ''}.</p><button className="boton" onClick={() => { if (busca) abrir({ t: 'agregar', nombre: busca }); else ponZona(''); }}>{busca ? `Agregar «${busca}»` : 'Ver toda Ensenada'}</button></>
      : lado === 'fui' ? <><p>Aquí se van poniendo a color los cafés que visitemos.</p><button className="boton" onClick={() => abrir({ t: 'calificar' })}>Calificar el primero</button><button className="enlace" onClick={() => abrir({ t: 'pegar' })}>Ya tengo una lista en Notas</button></> : lado === 'quiero' ? <p>Abre un café y toca «Queremos ir» para guardarlo aquí.</p> : <p>Ya fuimos a todos. Cuando abra uno nuevo aparecerá aquí solo.</p>}</div>}
    {vistos.length > 0 && <button className="enlace pie" onClick={() => abrir({ t: 'agregar' })}>¿Falta alguno? Agrégalo</button>}
  </div>;
}

const Celda = memo(function Celda({ c, r, d, nuevo, prisa }: { c: Cafe; r?: Resumen; d?: string; nuevo: boolean; prisa: boolean }) {
  const abrir = useIr((s) => s.abrir), s = semilla(c.id), monta = ['banda', 'banda', 'marco', 'banda', 'lleno'][s % 5];
  return <li data-cafe={c.id}><button className={`celda ${monta}`} onClick={() => abrir({ t: 'cafe', id: c.id })} aria-label={`${c.nombre}, ${c.zona}${r ? `, ${estrellas(r.total)} de 5 estrellas` : ''}`}>
    <Foto cafe={c} px={360} color={!!r} prisa={prisa} letrero />
    <span className="arriba">{r ? <Estrellas valor={estrellas(r.total)} talla={15} semilla={s % 50} extra={r.total > 100} /> : d ?? (nuevo ? <b>Nuevo</b> : porConfirmar(c) ? 'Por confirmar' : '')}</span>
    <Sub>{c.nombre}</Sub>
  </button></li>;
});
