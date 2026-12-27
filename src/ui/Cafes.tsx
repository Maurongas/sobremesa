import { motion } from 'motion/react';
import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { cafeDeHoy, esNuevo, fecha, hoy, lejos, metros, plano, seVe, ZONAS, type Cafe } from '../lib/datos';
import { COLOR, semilla, tintaDe } from '../lib/figuras';
import { useApp, useCafes, type Novedades } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { estrellas, resumir, type Resumen, type Visita } from '../lib/rubrica';
import { papel, pegar } from '../lib/sonido';
import { RESORTE } from '../lib/vuelo';
import { aveDe, Cameo, Volando } from './Aves';
import { Foto } from './Foto';
import { Pegadas } from './Estampas';
import { Cartel, Estrellas, Poster, Sub } from './Papel';

/** En enteros, para que dos cafés igual de confirmados sí empaten. */
export const peso = (c: Cafe) => Math.round((c.seguro ?? 1) * 20) + (c.foto ? 6 : 0) + (c.ig ? 3 : 0);
type Lado = 'por' | 'fui' | 'quiero';
export const agrupar = (vs: Visita[]) => { const m = new Map<string, Visita[]>(); for (const v of vs) m.set(v.cafe, [...(m.get(v.cafe) ?? []), v]); return new Map([...m].map(([id, l]) => [id, resumir(l)!])); };
/** Los que se enseñan: abiertos, y además los que ya son suyos aunque nadie los haya confirmado. */
export const useVivos = () => { const cafes = useCafes(), visitas = useApp((e) => e.visitas), ocultos = useApp((e) => e.ocultos), quiero = useApp((e) => e.quiero), confirmados = useApp((e) => e.confirmados); return useMemo(() => { const r = agrupar(visitas), mios = new Set([...quiero, ...confirmados]); return { resumen: r, vivos: cafes.filter((c) => r.has(c.id) || (!ocultos[c.id] && (seVe(c) || (!c.fuera && mios.has(c.id))))) }; }, [cafes, visitas, ocultos, quiero, confirmados]); };

export const contarNovedades = ({ nuevos: n, cerraron: c }: Novedades) => [n.length && `${n.length} ${n.length === 1 ? 'nuevo' : 'nuevos'}`, c.length && `${c.length} ${c.length === 1 ? 'cerró' : 'cerraron'}`].filter(Boolean).join(', ');
/** Pregunta en ese momento qué cafés hay y dice qué cambió. */
export const useRefrescar = () => { const { actualizar, buscando } = useApp(), { abrir, avisar } = useIr(); return { buscando, refrescar: async () => { if (useApp.getState().buscando) return; papel(); try { const n = await actualizar(); if (n.nuevos.length || n.cerraron.length) { pegar(3); abrir({ t: 'novedades', ...n }); } else avisar('Todo al día: no hay cambios.'); } catch { avisar('No se pudo actualizar. Revisa tu internet.'); } } }; };

export function Cafes() {
  const { vivos, resumen } = useVivos(), cafes = useCafes(), { quiero, aqui, primera, lista, falla, ubicar, ocultos, novedades, mirado } = useApp(), abrir = useIr((s) => s.abrir), avisar = useIr((s) => s.avisar), { buscando, refrescar } = useRefrescar();
  const [lado, ponLado] = useState<Lado>('por'), [busca, ponBusca] = useState(''), [zona, ponZona] = useState(''), [orden, ponOrden] = useState(''), q = useDeferredValue(plano(busca)), jalado = useRef(false);
  const por = vivos.filter((c) => !resumen.has(c.id)), fui = vivos.filter((c) => resumen.has(c.id)), quieren = vivos.filter((c) => quiero.includes(c.id)), base = { por, fui, quiero: quieren }[lado];
  const ordenes: [string, string][] = lado === 'fui' ? [['mejor', 'Mejores primero'], ['reciente', 'Recientes'], ['cerca', 'Cerca de mí'], ['az', 'A a la Z']] : [['conocido', 'Más conocidos'], ['cerca', 'Cerca de mí'], ['nuevo', 'Nuevos primero'], ['az', 'A a la Z']], va = ordenes.some(([k]) => k === orden) ? orden : ordenes[0][0];
  const pasa = (c: Cafe) => (!zona || c.zona === zona) && (!q || plano(`${c.nombre} ${c.dir ?? ''} ${c.zona}`).includes(q));
  const vistos = useMemo(() => {
    const l = base.filter(pasa), az = (a: Cafe, b: Cafe) => a.nombre.localeCompare(b.nombre, 'es'), dist = (c: Cafe) => (aqui && c.lat ? metros(aqui, c) : 1e9);
    const f: Record<string, (a: Cafe, b: Cafe) => number> = { az, mejor: (a, b) => resumen.get(b.id)!.total - resumen.get(a.id)!.total || az(a, b), reciente: (a, b) => resumen.get(b.id)!.ultima.localeCompare(resumen.get(a.id)!.ultima), cerca: (a, b) => dist(a) - dist(b) || az(a, b), nuevo: (a, b) => (b.desde ?? '').localeCompare(a.desde ?? '') || az(a, b), conocido: (a, b) => peso(b) - peso(a) || semilla(a.id) - semilla(b.id) };
    return l.sort(f[va]);
  }, [vivos, resumen, lado, zona, q, va, aqui, quiero]);
  const enDuda = useMemo(() => (q.length > 2 ? cafes.filter((c) => c.duda && !c.fuera && !ocultos[c.id] && !resumen.has(c.id) && !vivos.includes(c) && plano(c.nombre).includes(q)).slice(0, 8) : []), [cafes, vivos, q]);
  const [cuantas, ponCuantas] = useState(36), fondo = useRef<HTMLDivElement>(null); useEffect(() => ponCuantas(36), [lado, zona, q, va]);
  useEffect(() => { if (!fondo.current) return; const o = new IntersectionObserver((x) => x[0].isIntersecting && ponCuantas((n) => n + 60), { rootMargin: '900px' }); o.observe(fondo.current); return () => o.disconnect(); }, [cuantas, vistos]);
  const cambiarOrden = async (o: string) => { if (o === 'cerca' && !aqui && !(await ubicar())) return avisar('Para ordenar por cercanía, permite la ubicación en Ajustes de tu iPhone.'); ponOrden(o); };
  const titulo = { por: por.length ? `Nos faltan ${por.length}` : 'No falta ninguno', fui: fui.length ? `Llevamos ${fui.length}` : 'Todavía ninguno', quiero: quieren.length ? `Queremos ir a ${quieren.length}` : '¿A dónde vamos?' }[lado], deHoy = useMemo(() => cafeDeHoy(lista?.cafes ?? []), [lista]), color = { por: COLOR.rojo, fui: COLOR.verde, quiero: COLOR.azul }[lado];
  const cuando = mirado && new Date(mirado).toLocaleDateString('sv-SE') === hoy() ? 'hoy' : lista ? `el ${fecha(lista.revisado, { day: 'numeric', month: 'short' })}` : '', hayNoticia = novedades.nuevos.length + novedades.cerraron.length > 0;
  // En el iPhone la pantalla rebota al jalarla: si se jaló bastante, al soltar se actualiza.
  return <div className="pantalla cafes" onScroll={(e) => { if (e.currentTarget.scrollTop < -64) jalado.current = true; }} onTouchEnd={() => { if (jalado.current) void refrescar(); jalado.current = false; }}>
    <Poster color={color} semilla={lado.length} ave={<Cameo key={lado} ave={aveDe({ por: 0, fui: 1, quiero: 3 }[lado])} />}>
      <div className="alDia"><span>{buscando ? 'Buscando cafés…' : cuando && `Lista revisada ${cuando}`}</span><button onClick={() => void refrescar()} disabled={buscando}><svg viewBox="0 0 24 24" aria-hidden="true" className={buscando ? 'gira' : ''}><path d="M20 11a8 8 0 1 0-2.300 6.300M20 4v7h-7" /></svg>Actualizar</button></div>
      <Cartel key={lado} color="#fff" max={148}>{lista ? titulo : 'Sobremesa'}</Cartel>{buscando && <Volando />}
    </Poster>
    <div className="lados" role="tablist" aria-label="Qué cafés ver">{([['por', 'Por ir', por.length], ['fui', 'Ya fuimos', fui.length], ['quiero', 'Queremos ir', quieren.length]] as const).map(([k, t, n]) => <button key={k} role="tab" aria-selected={lado === k} onClick={() => ponLado(k)}>{t} <span>{n}</span>{lado === k && <motion.i layoutId="lado" transition={RESORTE} />}</button>)}</div>
    {hayNoticia && <button className="noticia" onClick={() => abrir({ t: 'novedades', ...novedades })}><Volando talla={52} /><span><strong>{contarNovedades(novedades)}</strong><small>Ver qué cambió</small></span></button>}
    <div className="filtros">
      <input type="search" value={busca} onChange={(e) => ponBusca(e.target.value)} placeholder="Busca un café o una calle" aria-label="Buscar" enterKeyHint="search" />
      <label className="elige"><span className="solo-voz">Zona</span><select value={zona} onChange={(e) => ponZona(e.target.value)}><option value="">Toda Ensenada</option>{ZONAS.map((z) => <option key={z}>{z}</option>)}</select></label>
      <label className="elige"><span className="solo-voz">Orden</span><select value={va} onChange={(e) => void cambiarOrden(e.target.value)}>{ordenes.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
    </div>
    {lado === 'por' && !q && vistos.length > 1 && <div className="hoy">{deHoy && !zona && <button className="dehoy" data-cafe={deHoy.id} onClick={() => abrir({ t: 'cafe', id: deHoy.id })}><Foto cafe={deHoy} px={200} color prisa /><span><small>Café de hoy</small><strong>{deHoy.nombre}</strong></span></button>}<button className="tomar azul" onClick={() => abrir({ t: 'azar', ids: vistos.map((c) => c.id) })}>Al azar</button><button className="tomar verde" onClick={() => abrir({ t: 'baraja' })}>¿Cuáles conocemos?</button></div>}
    {vistos.length > 0 && <ul className="contactos" key={lado}>{vistos.slice(0, cuantas).map((c, i) => <Celda key={c.id} c={c} r={resumen.get(c.id)} d={aqui && va === 'cerca' && c.lat ? lejos(metros(aqui, c)) : undefined} nuevo={esNuevo(c, primera)} prisa={i < 12} grande={!q && vistos.length > 8 && (i % 17 === 0 || i % 17 === 10)} />)}</ul>}{vistos.length > cuantas && <div ref={fondo} className="sigue" />}
    {enDuda.length > 0 && <section className="dudas"><h2>Sin confirmar</h2><p className="de">Salen en algún mapa, pero no pudimos comprobar que sigan abiertos.</p><ul className="renglones">{enDuda.map((c) => <li key={c.id}><button onClick={() => abrir({ t: 'cafe', id: c.id })}><Foto cafe={c} px={120} /><span><strong>{c.nombre}</strong><small>{c.dir ?? c.zona}</small></span></button></li>)}</ul></section>}
    {!vistos.length && !enDuda.length && <div className="vacio">{!lista ? falla ? <><p>{falla}</p><button className="boton" onClick={() => void refrescar()}>Intentar otra vez</button></> : <p>Buscando los cafés de Ensenada…</p>
      : busca || zona ? <><p>No hay ninguno así{zona ? ` en ${zona}` : ''}.</p><button className="boton" onClick={() => { if (busca) abrir({ t: 'agregar', nombre: busca }); else ponZona(''); }}>{busca ? `Agregar «${busca}»` : 'Ver toda Ensenada'}</button></>
      : lado === 'fui' ? <><p>Aquí se van poniendo a todo color los cafés que visitemos.</p><button className="boton" onClick={() => abrir({ t: 'baraja' })}>Decir cuáles conocemos</button><button className="enlace" onClick={() => abrir({ t: 'pegar' })}>Ya tengo una lista en Notas</button></> : lado === 'quiero' ? <p>Abre un café y toca «Queremos ir» para guardarlo aquí.</p> : <p>Ya fuimos a todos. Cuando abra uno nuevo aparecerá aquí solo.</p>}</div>}
    {vistos.length > 0 && <button className="enlace pie" onClick={() => abrir({ t: 'agregar' })}>¿Falta alguno? Agrégalo</button>}
  </div>;
}

export const Celda = memo(function Celda({ c, r, d, nuevo, prisa, grande }: { c: Cafe; r?: Resumen; d?: string; nuevo?: boolean; prisa?: boolean; grande?: boolean }) {
  const abrir = useIr((s) => s.abrir), s = semilla(c.id);
  return <li data-cafe={c.id} className={grande ? 'grande' : ''} style={{ '--t': tintaDe(c.id) } as CSSProperties}><button className={`celda ${r ? 'vista' : ''}`} onClick={() => abrir({ t: 'cafe', id: c.id })} aria-label={`${c.nombre}, ${c.zona}${r ? `, ${estrellas(r.total)} de 5 estrellas` : ''}${nuevo ? ', nuevo' : ''}`}>
    <Foto cafe={c} px={grande ? 720 : 360} color={!!r} prisa={prisa} letrero />
    {(r || d || nuevo) && <span className="arriba">{r ? <Estrellas valor={estrellas(r.total)} talla={grande ? 26 : 16} semilla={s % 50} extra={r.total > 100} /> : d ?? <b>Nuevo</b>}</span>}
    {r && r.estampas.length > 0 && <Pegadas ids={r.estampas.slice(0, grande ? 4 : 2)} talla={grande ? 44 : 30} />}
    <Sub>{c.nombre}</Sub>
  </button></li>;
});

/** Lo que cambió desde la última vez: los que abrieron y los que ya no están. */
export function Llegaron({ nuevos, cerraron }: Novedades) {
  const cafes = useCafes(), m = new Map(cafes.map((c) => [c.id, c])), { resumen } = useVivos(), n = nuevos.flatMap((id) => m.get(id) ?? []).sort((a, b) => peso(b) - peso(a)), x = cerraron.flatMap((id) => m.get(id) ?? []);
  useEffect(() => () => useApp.getState().poner({ novedades: { nuevos: [], cerraron: [] } }), []);
  return <div className="llegaron"><div className="trae"><Volando talla={150} /></div><Cartel color={COLOR.verde}>{n.length ? n.length === 1 ? 'Llegó uno nuevo' : `Llegaron ${n.length}` : x.length === 1 ? 'Cerró uno' : `Cerraron ${x.length}`}</Cartel>
    {n.length > 0 && <ul className="contactos">{n.map((c, i) => <Celda key={c.id} c={c} r={resumen.get(c.id)} prisa={i < 12} />)}</ul>}
    {x.length > 0 && <section><h2 style={{ color: COLOR.rojo }}>Ya no están</h2><p className="de">Se quitaron de la lista. Si fuiste a alguno, tu visita sigue en el registro.</p><p className="tachados">{x.map((c) => <s key={c.id}>{c.nombre}</s>)}</p></section>}</div>;
}
