import { AnimatePresence, animate, LayoutGroup, motion, useMotionValue, useMotionValueEvent, type MotionValue } from 'motion/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { fecha, hoy, lejos, metros, plano, type Cafe } from '../lib/datos';
import { alto, COLOR, estrella, semilla, type Figura } from '../lib/figuras';
import { achicar, todosPuntos, useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { alVuelo, contar, CRITERIOS, decir, estrellas, RARO, TOPE_MAS, TOPE_MENOS, totalDe, VALE_MAS, VALE_MENOS, type Clave, type Criterio, type Nota, type Notas, type Visita } from '../lib/rubrica';
import { nivel as sonarNivel, papel, pegar, rayar } from '../lib/sonido';
import { quieto, RESORTE } from '../lib/vuelo';
import { Pegadas, Planilla } from './Estampas';
import { Foto } from './Foto';
import { Cartel, EstrellasVivas, Lapiz, NombreCartel, Rayada, RayadaViva, Sub } from './Papel';

export const FIGURA: Record<Clave, Figura> = { cafe: 'taza', atencion: 'campana', lugar: 'sillon', precio: 'moneda' };
const VACIA: Notas = { cafe: null, atencion: null, lugar: null, precio: null };
/** Dónde se pega cada recorte sobre la foto: por las orillas, para no taparla. */
export const PEGUES: [number, number, number][] = [[2, 3, -5], [56, 9, 4], [3, 70, 3], [50, 60, -4], [30, 24, 2], [4, 42, -3], [54, 36, 5], [28, 84, -2], [6, 18, 4], [48, 78, 3]];

/** `cero`: se borra lo que tenía y se juega otra vez; hasta terminar no se pierde lo anterior. `cola`: las visitas que siguen después de esta. */
export function Calificar({ id, visita, cero, cola }: { id?: string; visita?: string; cero?: boolean; cola?: string[] }) { const [cual, pon] = useState(id), c = useCafes().find((x) => x.id === cual); return c ? <Jugar c={c} visita={visita} cero={cero} cola={cola} /> : <Cual elegir={pon} />; }

function Cual({ elegir }: { elegir: (id: string) => void }) {
  const cafes = useCafes(), { aqui, ubicar, ocultos } = useApp(), abrir = useIr((s) => s.abrir), avisar = useIr((s) => s.avisar), [t, pon] = useState(''), q = plano(t);
  const l = useMemo(() => cafes.filter((c) => !ocultos[c.id] && !c.cerro && (!c.duda || q.length > 2) && (!q || plano(`${c.nombre} ${c.dir ?? ''}`).includes(q))).sort((a, b) => (aqui ? (a.lat ? metros(aqui, a) : 1e9) - (b.lat ? metros(aqui, b) : 1e9) : Number(!!a.duda) - Number(!!b.duda) || (b.seguro ?? 1) - (a.seguro ?? 1))).slice(0, 40), [cafes.length, q, aqui, ocultos]);
  useEffect(() => { void navigator.permissions?.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted' && !useApp.getState().aqui) void ubicar(); }).catch(() => {}); }, []);
  return <div className="cual"><Cartel color={COLOR.azul}>¿A cuál fuimos?</Cartel>
    <input type="search" value={t} onChange={(e) => pon(e.target.value)} placeholder="Escribe el nombre" aria-label="Buscar café" />
    {!aqui && !q && <button className="boton hueco ancho" onClick={() => void ubicar().then((ok) => !ok && avisar('No se pudo leer tu ubicación. Búscalo por nombre.'))}>Ver los que tengo cerca</button>}
    <ul className="renglones">{l.map((c) => <li key={c.id}><button onClick={() => { papel(); elegir(c.id); }}><Foto cafe={c} px={120} color /><span><strong>{c.nombre}</strong><small>{[aqui && c.lat && lejos(metros(aqui, c)), c.dir ?? c.zona].filter(Boolean).join(' · ')}</small></span></button></li>)}</ul>
    <button className="enlace pie" onClick={() => abrir({ t: 'agregar', nombre: t })}>{t && !l.length ? `Agregar «${t}»` : 'No está en la lista'}</button>
  </div>;
}

/** Cuatro deslizadas y ya quedó. Lo demás se pega encima si dan ganas. */
function Jugar({ c, visita, cero, cola }: { c: Cafe; visita?: string; cero?: boolean; cola?: string[] }) {
  const [v, ponV] = useState<Visita>(() => { const a = useApp.getState().visitas.find((x) => x.id === visita); return a ? (cero ? { ...a, notas: VACIA } : a) : { id: crypto.randomUUID(), cafe: c.id, fecha: hoy(), notas: VACIA, mas: [], menos: [], creada: Date.now() }; });
  const antes = useRef(!!visita && !cero && v.directa == null).current, [nueva, ponNueva] = useState(!antes), [saltadas, ponSaltadas] = useState<Clave[]>(antes ? CRITERIOS.filter((k) => v.notas[k.clave] == null).map((k) => k.clave) : []), [paso, irA] = useState(antes ? 4 : 0), avisar = useIr((s) => s.avisar), caja = useRef<HTMLDivElement>(null);
  const ya = useRef(antes), una = useRef(v), valor = useMotionValue(antes ? Math.min(5, totalDe(v) / 20) : 0), k = CRITERIOS[paso] as Criterio | undefined;
  const cambiar = (x: Partial<Visita>, foto?: Blob | null) => { const n = { ...una.current, ...x }; una.current = n; ponV(n); if (ya.current) void useApp.getState().visitar(n, foto).catch(() => avisar('No se pudo guardar. Libera espacio en tu iPhone e intenta otra vez.')); };
  const contesta = (clave: Clave, nota: Nota | null) => {
    const notas = { ...una.current.notas, [clave]: nota }, sal = nota == null ? [...new Set([...saltadas, clave])] : saltadas.filter((s) => s !== clave), falta = CRITERIOS.findIndex((x) => notas[x.clave] == null && !sal.includes(x.clave));
    if (falta < 0 && CRITERIOS.every((x) => notas[x.clave] == null)) { avisar('Califica al menos una cosa.'); ponSaltadas([]); cambiar({ notas: VACIA }); return irA(0); }
    if (falta < 0) ya.current = true; ponSaltadas(sal); cambiar({ notas, directa: undefined }); papel(); irA(falta < 0 ? 4 : falta);
  };
  const deCero = () => { papel(); ya.current = false; ponNueva(true); ponSaltadas([]); valor.set(0); cambiar({ notas: VACIA }); irA(0); };
  useLayoutEffect(() => { caja.current?.closest('.hoja')?.scrollTo(0, 0); if (paso && document.activeElement === document.body) caja.current?.focus({ preventScroll: true }); }, [paso]);
  return <LayoutGroup><div ref={caja} tabIndex={-1} className={`jugar ${k ? 'va' : 'final'}`}>
    {k ? <>
      <motion.div layoutId="estrellas" className="enVivo" transition={RESORTE}><EstrellasVivas mv={valor} semilla={v.creada % 50} /></motion.div>
      <Pregunta key={k.clave} k={k} nombre={c.nombre} inicial={v.notas[k.clave]} regresa={v.notas[k.clave] != null || saltadas.includes(k.clave)} mover={(x) => valor.set(alVuelo(una.current.notas, k.clave, x))} contesta={(n) => contesta(k.clave, n)} pista={paso === 0 && !useApp.getState().visitas.length} />
      <Bandeja v={v} saltadas={saltadas} paso={paso} irA={irA} />
    </> : <Final v={v} c={c} valor={valor} nueva={nueva} cola={cola} deCero={deCero} cambiar={cambiar} bandeja={<Bandeja v={v} saltadas={saltadas} paso={4} irA={irA} />} />}
  </div></LayoutGroup>;
}

/** Las cuatro figuras: las que faltan a lápiz, las hechas ya rayadas. Tocar una la trae de vuelta. */
function Bandeja({ v, saltadas, paso, irA }: { v: Visita; saltadas: Clave[]; paso: number; irA: (n: number) => void }) {
  const partes = contar(v.notas, 0, 0).partes;
  return <div className="bandeja">{CRITERIOS.map((k, i) => { const n = v.notas[k.clave], hecha = n != null || saltadas.includes(k.clave), f = FIGURA[k.clave]; return <button key={k.clave} disabled={!hecha || i === paso} className={i === paso ? 'toca' : ''} style={{ color: COLOR[k.color] }} onClick={() => { papel(); irA(i); }} aria-label={n ? `${k.nombre}: ${n} de 5, ${k.niveles[n - 1][0]}. Cambiar` : `${k.nombre}${hecha ? ': no aplica. Cambiar' : ''}`}>
    <span className="hueco"><Lapiz figura={f} />{hecha && i !== paso && <motion.span layoutId={`f-${k.clave}`} className="chica" transition={RESORTE}><Rayada figura={f} nivel={(n ?? 0) / 5} color={COLOR[k.color]} quieta /></motion.span>}</span>
    {paso === 4 && <small><b>{k.nombre}</b>{n ? `${partes[i].puntos}/${partes[i].de}` : 'No aplica'}</small>}</button>; })}</div>;
}

/** Rayar la figura es calificar: el dedo sube, el plumón la llena, y al soltar entra la que sigue. */
function Pregunta({ k, nombre, inicial, regresa, mover: avisa, contesta, pista }: { k: Criterio; nombre: string; inicial: Nota | null; regresa: boolean; mover: (n: number) => void; contesta: (n: Nota | null) => void; pista: boolean }) {
  const f = FIGURA[k.clave], [abajo, arriba] = [alto[f][1], alto[f][0]], lleno = useMotionValue<number>(inicial ?? 0), [n, ponN] = useState<number>(inicial ?? 0), caja = useRef<HTMLDivElement>(null), jala = useRef<{ y: number; t: number } | null>(null), va = useRef<{ stop: () => void } | null>(null), reloj = useRef(0), tocado = useRef(false);
  const mover = (x: number) => { const b = Math.max(1, Math.round(x)); if (b !== n || !lleno.get()) { sonarNivel(b); ponN(b); } lleno.set(x); avisa(x); };
  const leer = (e: PointerEvent) => { const r = caja.current!.getBoundingClientRect(), y = ((e.clientY - r.top) / r.height) * 300; return Math.max(0.25, Math.min(5, ((abajo - y) / (abajo - arriba)) * 5)); };
  const asentar = (x: Nota) => { va.current?.stop(); clearTimeout(reloj.current); ponN(x); const fin = () => { reloj.current = window.setTimeout(() => contesta(x), quieto() ? 350 : 430); }; if (quieto()) { lleno.set(x); avisa(x); return fin(); } va.current = animate(lleno, x, { type: 'spring', stiffness: 520, damping: 26, onUpdate: avisa }); fin(); };
  const empieza = () => { tocado.current = true; va.current?.stop(); clearTimeout(reloj.current); };
  useEffect(() => { if (!pista || quieto()) return; let vivo = true; const demo = async () => { await new Promise((r) => setTimeout(r, 1100)); while (vivo && !tocado.current) { const a = animate(lleno, [0, 2.6, 0], { duration: 1.9, times: [0, 0.55, 1], ease: 'easeInOut' }); va.current = a; await a; await new Promise((r) => setTimeout(r, 2600)); } }; void demo(); return () => { vivo = false; }; }, []);
  useEffect(() => () => { va.current?.stop(); clearTimeout(reloj.current); }, []);
  return <section className="pregunta" onPointerDown={(e) => { if ((e.target as Element).closest('button')) return; empieza(); e.currentTarget.setPointerCapture(e.pointerId); jala.current = { y: e.clientY, t: e.timeStamp }; mover(leer(e)); }}
    onPointerMove={(e) => { const j = jala.current; if (!j) return; rayar(Math.abs(e.clientY - j.y) / Math.max(1, e.timeStamp - j.t)); jala.current = { y: e.clientY, t: e.timeStamp }; mover(leer(e)); }}
    onPointerUp={(e) => { if (!jala.current) return; jala.current = null; asentar(Math.max(1, Math.round(leer(e))) as Nota); }} onPointerCancel={() => { if (!jala.current) return; jala.current = null; asentar(Math.max(1, Math.round(lleno.get())) as Nota); }}>
    <div className="titulo"><Cartel color={COLOR[k.color]} max={Math.min(150, innerHeight * 0.155)}>{k.nombre}</Cartel><p className="de" aria-live="polite">{k.pregunta} <span>{nombre}</span></p></div>
    <div className="lienzo"><motion.div ref={caja} className="figurota" layoutId={`f-${k.clave}`} initial={regresa ? false : { opacity: 0, x: 150, rotate: 9 }} animate={{ opacity: 1, x: 0, rotate: 0 }} transition={RESORTE}><RayadaViva figura={f} mv={lleno} color={COLOR[k.color]} /></motion.div>
      <div className="marcas" role="group" aria-label={k.pregunta}>{[5, 4, 3, 2, 1].map((x) => <button key={x} aria-pressed={x === n} aria-label={`${x} de 5: ${k.niveles[x - 1].join('. ')}`} className={x === n ? 'es' : ''} style={{ top: `${(abajo + arriba) / 6 - (x - 3) * Math.max(15, (abajo - arriba) / 15)}%`, color: x === n ? COLOR[k.color] : undefined }} onClick={() => { empieza(); sonarNivel(x); asentar(x as Nota); }}>{x}</button>)}</div></div>
    <div className="frase" aria-hidden="true">{n ? <motion.div key={n} initial={{ scale: 0.9, rotate: -1.5 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 700, damping: 22 }}><Sub className="titular">{k.niveles[n - 1][0]}</Sub><p>{k.niveles[n - 1][1]}</p></motion.div> : <div><Sub className="titular">Sube el dedo</Sub><p>Llénalo hasta donde se lo ganó y suelta.</p></div>}</div>
    <button className="enlace" onClick={() => { empieza(); contesta(null); }}>{k.noAplica}</button>
  </section>;
}

function Confeti() {
  const l = useMemo(() => Array.from({ length: 20 }, (_, i) => ({ x: Math.random() * 100, d: 1.7 + Math.random() * 1.3, r: Math.random() * 700 - 350, s: 14 + Math.random() * 20, t: Math.random() * 0.5, c: [COLOR.azul, COLOR.rojo, '#c79d6c', '#ffe071'][i % 4] })), []);
  return <div className="confeti" aria-hidden="true">{l.map((p, i) => <motion.svg key={i} viewBox="-106 -106 212 212" style={{ left: `${p.x}%`, width: p.s, height: p.s }} initial={{ y: -40, rotate: 0 }} animate={{ y: innerHeight + 60, x: [0, 26, -20, 12], rotate: p.r }} transition={{ duration: p.d, delay: 0.75 + p.t, ease: [0.3, 0.1, 0.7, 1] }}><path d={estrella(i + 1)} fill={p.c} /></motion.svg>)}</div>;
}

/** El momento: las estrellas bajan y crecen, la foto toma color, y encima se arma el collage. */
function Final({ v, c, valor, nueva, cola, deCero, cambiar, bandeja }: { v: Visita; c: Cafe; valor: MotionValue<number>; nueva: boolean; cola?: string[]; deCero: () => void; cambiar: (x: Partial<Visita>, foto?: Blob | null) => void; bandeja: React.ReactNode }) {
  const { cerrar, avisar, abrir, cambiar: irAOtra } = useIr(), propios = useApp((e) => e.puntos), k = contar(v.notas, v.mas.length, v.menos.length), e = estrellas(k.total), caja = useRef<HTMLDivElement>(null), elegir = useRef<HTMLInputElement>(null), num = useRef<HTMLSpanElement>(null), [nota, ponNota] = useState(v.nota ?? ''), [seguro, ponSeguro] = useState(false), dichos = (t: 'mas' | 'menos') => todosPuntos({ puntos: propios }, t);
  useMotionValueEvent(valor, 'change', (x) => { if (num.current) num.current.textContent = x.toFixed(1); });
  useEffect(() => { const a = animate(valor, e, { duration: quieto() ? 0 : 0.5, ease: [0.2, 0.8, 0.2, 1] }); return () => a.stop(); }, [e]);
  useEffect(() => { if (!nueva || quieto()) return; const l = caja.current!.querySelectorAll('.una'), ts = [...l].slice(0, Math.max(1, Math.ceil(e))).map((el, i) => setTimeout(() => { pegar(i); animate(el, { scale: [1, 1.5, 0.94, 1], y: [0, -10, 0, 0] }, { duration: 0.4, ease: 'easeOut' }); }, 520 + [0, 130, 245, 345, 430][i])); return () => ts.forEach(clearTimeout); }, []);
  const quitar = (tipo: 'mas' | 'menos', id: string) => { papel(); cambiar({ [tipo]: v[tipo].filter((x) => x !== id) }); }, poner = (tipo: 'mas' | 'menos', id: string) => { pegar(v[tipo].length); cambiar({ [tipo]: [...v[tipo], id] }); };
  const puestas = [...v.mas.map((id) => ({ id, tipo: 'mas' as const })), ...v.menos.map((id) => ({ id, tipo: 'menos' as const }))].flatMap((p) => { const t = dichos(p.tipo).find((x) => x.id === p.id)?.texto; return t ? [{ ...p, texto: t }] : []; });
  const guardaNota = () => { if (nota.trim() !== (v.nota ?? '')) cambiar({ nota: nota.trim() || undefined }); }, estampas = v.estampas ?? [];
  const sigue = () => { guardaNota(); const visitas = useApp.getState().visitas, l = (cola ?? []).flatMap((x) => visitas.find((y) => y.id === x) ?? []); if (l.length) irAOtra({ t: 'calificar', id: l[0].cafe, visita: l[0].id, cero: true, cola: l.slice(1).map((x) => x.id) }); else cerrar(); };
  return <div ref={caja}>
    {nueva && k.total >= 90 && !quieto() && <Confeti />}
    <NombreCartel nombre={c.nombre} color={COLOR.rojo} max={104} />
    <div className={`montada ${nueva ? 'revela' : ''}`}><button className="cambia" onClick={() => elegir.current?.click()} aria-label={v.foto ? 'Cambiar la foto' : 'Poner una foto de esta visita'}><Foto cafe={c} visita={v.foto ? v.id : undefined} px={720} color prisa />{nueva && <span className="antes" aria-hidden="true"><Foto cafe={c} visita={v.foto ? v.id : undefined} px={720} prisa letrero /></span>}</button>
      {!v.foto && <button className="tirita tufoto" onClick={() => elegir.current?.click()}>+ Tu foto</button>}
      {puestas.map((p, i) => { const [x, y, g] = PEGUES[i % PEGUES.length]; return <motion.button key={p.id} layoutId={`t-${p.id}`} className={`tirita puesta ${p.tipo}`} style={{ left: `${x}%`, top: `${y}%`, rotate: g }} transition={RESORTE} onClick={() => quitar(p.tipo, p.id)} aria-label={`Quitar: ${p.texto}`}>{p.texto}</motion.button>; })}
      <Pegadas ids={estampas} talla={58} /><Sub className="grande">{decir(k.total)}</Sub></div>
    <input ref={elegir} type="file" accept="image/*" hidden onChange={async (ev) => { const f = ev.target.files?.[0]; ev.target.value = ''; if (f) try { const b = await achicar(f); papel(); cambiar({ foto: true }, b); } catch { avisar('Esa foto no se pudo abrir. Prueba con otra.'); } }} />
    <div className="veredicto" role="img" aria-label={`${e.toFixed(1)} de 5 estrellas. ${decir(k.total)}`}><motion.div layoutId="estrellas" className="enGrande" transition={RESORTE}><EstrellasVivas mv={valor} semilla={v.creada % 50} extra={k.total > 100} /></motion.div><p className="numero"><span ref={num}>{valor.get().toFixed(1)}</span></p><p>{k.total} de 100 puntos{k.mas > 0 && <b> +{k.mas}</b>}{k.menos > 0 && <b className="peligro"> −{k.menos}</b>}</p></div>
    {bandeja}<button className="enlace pie decero" onClick={deCero}>Calificar de cero</button>
    <section className="riel"><h2 style={{ color: COLOR.azul }}>Estampas</h2><p className="de">Las inventas tú y no mueven las estrellas.</p><Planilla puestas={estampas} cambiar={(estampas) => cambiar({ estampas })} /></section>
    <Riel tipo="mas" titulo="Suma" que={`+${VALE_MAS} cada una, hasta ${TOPE_MAS}`} color={COLOR.verde} lista={dichos('mas').filter((p) => !v.mas.includes(p.id))} poner={(id) => poner('mas', id)} />
    <Riel tipo="menos" titulo="Resta" que={`−${VALE_MENOS} cada una, hasta ${TOPE_MENOS}`} color={COLOR.rojo} lista={dichos('menos').filter((p) => !v.menos.includes(p.id))} poner={(id) => poner('menos', id)} />
    <section className="riel"><h2 style={{ color: COLOR.ocre }}>El día</h2><p className="de">Si fue un día raro, no cuenta para el promedio.</p><div className="tiras raras"><label className="tirita dia"><span>{v.fecha === hoy() ? 'Hoy' : v.fecha ? fecha(v.fecha, { day: 'numeric', month: 'short' }) : 'Otro día'}</span><input type="date" value={v.fecha} max={hoy()} aria-label="Qué día fueron" onChange={(ev) => ev.target.value && cambiar({ fecha: ev.target.value })} /></label>{RARO.map((r) => <button key={r} className="tirita" aria-pressed={v.raro === r} onClick={() => { papel(); cambiar({ raro: v.raro === r ? undefined : r }); }}>{r}</button>)}</div></section>
    <textarea className="postit" value={nota} onChange={(ev) => ponNota(ev.target.value)} onBlur={guardaNota} maxLength={400} rows={3} placeholder="Algo que no queremos olvidar…" aria-label="Nota" />
    <p className="de guardado">Ya quedó en el registro. <button className="enlace peligro" onClick={() => { if (!seguro) return ponSeguro(true); void useApp.getState().borrar(v.id); cerrar(); }}>{seguro ? '¿Borrarla? Toca otra vez' : 'Borrarla'}</button></p>
    <div className="abajo">{cola?.length ? <button className="boton hueco" onClick={() => { guardaNota(); cerrar(); }}>Ya estuvo</button> : <button className="boton hueco" onClick={() => { guardaNota(); abrir({ t: 'compartir', visita: v.id }); }}>Compartir</button>}<button className="boton" onClick={sigue}>{cola?.length ? `Siguiente (${cola.length})` : 'Listo'}</button></div>
  </div>;
}

/** Recortes para pegarle a la foto. Al tocarlos salen de aquí y vuelan al collage. */
function Riel({ tipo, titulo, que, color, lista, poner }: { tipo: 'mas' | 'menos'; titulo: string; que: string; color: string; lista: { id: string; texto: string }[]; poner: (id: string) => void }) {
  const guardar = useApp((e) => e.poner), propios = useApp((e) => e.puntos), [escribe, ponEscribe] = useState(false), [t, ponT] = useState('');
  return <section className="riel"><h2 style={{ color }}>{titulo}</h2><p className="de">{que}</p><motion.div layoutScroll className={`tiras ${tipo}`}>
    <AnimatePresence initial={false}>{lista.map((p) => <motion.button key={p.id} layoutId={`t-${p.id}`} className={`tirita ${tipo}`} style={{ rotate: ((semilla(p.id) % 7) - 3) * 0.4 }} transition={RESORTE} onClick={() => poner(p.id)}>{p.texto}</motion.button>)}</AnimatePresence>
    {escribe ? <form onSubmit={(e) => { e.preventDefault(); const x = t.trim(); if (x) { const id = `x-${crypto.randomUUID().slice(0, 8)}`; guardar({ puntos: [...propios, { id, texto: x.slice(0, 40), tipo }] }); poner(id); } ponEscribe(false); ponT(''); }}><input autoFocus value={t} onChange={(e) => ponT(e.target.value)} onBlur={() => !t.trim() && ponEscribe(false)} maxLength={40} placeholder="Escríbelo" aria-label="Otro punto" enterKeyHint="done" /></form> : <button className="tirita otro" onClick={() => ponEscribe(true)}>Otro…</button>}
  </motion.div></section>;
}
