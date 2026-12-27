import { animate } from 'motion';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { fecha, zonaDe, ZONAS } from '../lib/datos';
import { COLOR } from '../lib/figuras';
import { recuperar, respaldar, useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { candidatos, leerLista, PARECE } from '../lib/lista';
import type { Visita } from '../lib/rubrica';
import { nivel, pegar } from '../lib/sonido';
import { bajar } from '../lib/compartir';
import { Foto } from './Foto';
import { Cartel, Estrellas, Sub } from './Papel';

/** Baraja los que faltan y va frenando hasta quedarse con uno. */
export function Azar({ ids }: { ids: string[] }) {
  const cafes = useCafes(), m = new Map(cafes.map((c) => [c.id, c])), [i, pon] = useState(0), [fin, ponFin] = useState(false), [vuelta, otra] = useState(0), orden = useRef<string[]>([]), { cambiar } = useIr();
  useEffect(() => { orden.current = [...ids].sort(() => Math.random() - 0.5).slice(0, 14); ponFin(false); const n = orden.current.length - 1, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches; let ultimo = -1; if (quieto) { pon(n); ponFin(true); return; } const a = animate(0, n, { duration: 2.1, ease: [0.12, 0.7, 0.2, 1], onUpdate: (x) => { const k = Math.round(x); if (k !== ultimo) { ultimo = k; pon(k); nivel(k % 5); } }, onComplete: () => { ponFin(true); pegar(3); } }); return () => a.stop(); }, [vuelta]);
  const c = m.get(orden.current[i] ?? ids[0]); if (!c) return null;
  return <div className={`azar ${fin ? 'fin' : ''}`}><Cartel color={COLOR.azul}>{fin ? 'Hoy toca' : '¿A cuál vamos?'}</Cartel><div className="montada"><Foto cafe={c} px={320} color={fin} prisa /><Sub className="grande">{c.nombre}</Sub></div><p className="de" aria-live="polite">{fin ? `${c.dir ? `${c.dir}, ` : ''}${c.zona}` : ' '}</p><div className="abajo"><button className="boton hueco" disabled={!fin} onClick={() => otra(vuelta + 1)}>Otro</button><button className="boton" disabled={!fin} onClick={() => cambiar({ t: 'cafe', id: c.id })}>Ver café</button></div></div>;
}

export function Agregar({ nombre = '' }: { nombre?: string }) {
  const { mios, poner, ubicar } = useApp(), { cambiar, avisar } = useIr(), [n, ponN] = useState(nombre), [zona, ponZona] = useState('Centro'), [aqui, ponAqui] = useState(false), [dir, ponDir] = useState('');
  return <form className="formulario" onSubmit={(e) => { e.preventDefault(); if (!n.trim()) return; const p = aqui ? useApp.getState().aqui : undefined, id = `mio-${crypto.randomUUID()}`; poner({ mios: [...mios, { id, nombre: n.trim(), zona: p ? zonaDe(p) : zona, lat: p?.lat ?? 0, lon: p?.lon ?? 0, dir: dir.trim() || undefined, mio: true }] }); pegar(2); cambiar({ t: 'cafe', id }); }}>
    <Cartel color={COLOR.verde}>Uno más</Cartel><p className="de">Si luego aparece en los mapas, se junta solo con el de la lista.</p>
    <label>Nombre<input value={n} onChange={(e) => ponN(e.target.value)} maxLength={60} required placeholder="Como dice el letrero" /></label>
    <label>Calle<input value={dir} onChange={(e) => ponDir(e.target.value)} maxLength={80} placeholder="Opcional" /></label>
    {!aqui && <label>Zona<select value={zona} onChange={(e) => ponZona(e.target.value)}>{ZONAS.map((z) => <option key={z}>{z}</option>)}</select></label>}
    <button type="button" className={`boton hueco ancho ${aqui ? 'puesto' : ''}`} aria-pressed={aqui} onClick={async () => { if (aqui) return ponAqui(false); if (await ubicar()) ponAqui(true); else avisar('No se pudo leer tu ubicación. Elige la zona.'); }}>{aqui ? 'Ubicación tomada ✓' : 'Estoy aquí ahora'}</button>
    <div className="abajo"><button className="boton" disabled={!n.trim()}>Agregar</button></div></form>;
}

/** La lista de Notas entra completa: cada renglón busca su café y trae sus estrellas. */
export function Pegar() {
  const cafes = useCafes(), { cerrar, avisar } = useIr(), [t, pon] = useState(''), [cambios, cambiar] = useState<Record<number, string>>({}), [equis, ponEquis] = useState<'falta' | 'no'>('falta');
  const filas = useMemo(() => leerLista(t).map((r) => { const l = candidatos(r.nombre, cafes); return { r, l, id: l[0] && l[0].s >= PARECE ? l[0].c.id : '' }; }), [t, cafes.length]), pega = async () => { try { pon(await navigator.clipboard.readText()); } catch { avisar('Mantén presionado el papel y toca Pegar.'); } };
  const guardar = () => {
    const e = useApp.getState(), nuevos: typeof e.mios = [], visitas: Visita[] = [], quiero = [...e.quiero], tiene = new Set(e.visitas.map((v) => v.cafe)), ahora = Date.now();
    filas.forEach(({ r, id: propuesto }, i) => { let id = cambios[i] ?? propuesto; if (!id) { id = `mio-${crypto.randomUUID()}`; nuevos.push({ id, nombre: r.nombre, zona: '', lat: 0, lon: 0, mio: true }); } if (tiene.has(id)) return; if (r.estrellas != null || (r.cruz && equis === 'no')) { tiene.add(id); visitas.push({ id: crypto.randomUUID(), cafe: id, fecha: '', notas: { cafe: null, atencion: null, lugar: null, precio: null }, mas: [], menos: [], creada: ahora - i * 1000, directa: Math.round((r.estrellas ?? 0) * 20) }); } else if (!quiero.includes(id)) quiero.push(id); });
    e.poner({ mios: [...e.mios, ...nuevos], visitas: [...e.visitas, ...visitas], quiero: quiero.filter((q) => !tiene.has(q)) }); pegar(4); cerrar(); useIr.getState().a('registro'); avisar(`Listo: ${visitas.length} con estrellas${filas.length > visitas.length ? ` y ${filas.length - visitas.length} por visitar` : ''}.`);
  };
  return <div className="pegarlista"><Cartel color={COLOR.rojo}>Tu lista</Cartel>
    {!filas.length ? <><p className="de">Copia tu nota completa, con sus ⭐ y ❌, y pégala aquí.</p><textarea className="postit" value={t} onChange={(e) => pon(e.target.value)} rows={9} placeholder={'1. Un café ⭐⭐⭐⭐\n2. Otro ❌\n3. El de siempre ⭐⭐'} aria-label="Lista de cafés" /><button className="boton ancho" onClick={() => void pega()}>Pegar</button></>
      : <>{filas.some((f) => f.r.cruz) && <fieldset><legend>¿Qué significa ❌?</legend><div className="tiras raras">{([['falta', 'No hemos ido'], ['no', 'No nos gustó']] as const).map(([k, x]) => <button key={k} className="tirita" aria-pressed={equis === k} onClick={() => ponEquis(k)}>{x}</button>)}</div></fieldset>}
        <ol className="ranking">{filas.map(({ r, l, id }, i) => { const va = cambios[i] ?? id; return <motion.li key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 * (1 - 1 / (1 + i * 0.16)), duration: 0.28 }}><div><b>{i + 1}</b><span><strong>{r.nombre}</strong><label className={va ? '' : 'nuevo'}><span className="solo-voz">Cuál es</span><select value={va} onChange={(e) => cambiar({ ...cambios, [i]: e.target.value })}>{l.map((x) => <option key={x.c.id} value={x.c.id}>{x.c.nombre}{x.c.dir ? `, ${x.c.dir}` : ''}</option>)}<option value="">No está: agregarlo así</option></select></label></span>{r.estrellas != null || (r.cruz && equis === 'no') ? <Estrellas valor={r.estrellas ?? 0} talla={19} semilla={i} /> : <small>Por ir</small>}</div></motion.li>; })}</ol>
        <div className="abajo"><button className="boton hueco" onClick={() => { pon(''); cambiar({}); }}>Otra vez</button><button className="boton" onClick={guardar}>Guardar {filas.length}</button></div></>}
  </div>;
}

export function Ajustes() {
  const { sonido, poner, lista, ocultos, ocultar, visitas, respaldado, actualizar, puntos } = useApp(), cafes = useCafes(), { avisar } = useIr(), abre = useRef<HTMLInputElement>(null), [pide, ponPide] = useState<File>(), escondidos = cafes.filter((c) => ocultos[c.id]);
  const guardar = async () => { try { const b = await respaldar(), nombre = `sobremesa-${new Date().toLocaleDateString('sv-SE')}.json`, f = new File([b], nombre, { type: 'application/json' }); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else bajar(b, nombre); poner({ respaldado: Date.now() }); } catch (e) { if ((e as Error).name !== 'AbortError') avisar('No se pudo hacer el respaldo. Intenta otra vez.'); } };
  return <div className="ajustes"><Cartel color={COLOR.negro}>Ajustes</Cartel>
    <section><h2>Respaldo</h2><p>Todo vive en este iPhone: {visitas.length} {visitas.length === 1 ? 'visita' : 'visitas'} con sus fotos. Si borras la app se pierde, así que guarda una copia en Archivos de vez en cuando.</p>{respaldado > 0 && <p className="de">Última copia: {new Date(respaldado).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.</p>}<div className="par"><button className="boton" onClick={() => void guardar()}>Guardar copia</button><button className="boton hueco" onClick={() => abre.current?.click()}>Recuperar</button></div>
      <input ref={abre} type="file" accept=".json,application/json" hidden onChange={(e) => { ponPide(e.target.files?.[0]); e.target.value = ''; }} />{pide && <div className="aviso-serio"><p>Lo que hay ahora se cambia por lo que trae «{pide.name}».</p><div className="par"><button className="boton" onClick={async () => { try { await recuperar(pide); avisar('Listo, ya está todo de vuelta.'); void actualizar(); } catch { avisar('Ese archivo no es un respaldo de Sobremesa.'); } ponPide(undefined); }}>Cambiar</button><button className="boton hueco" onClick={() => ponPide(undefined)}>Cancelar</button></div></div>}</section>
    <section><h2>Lista de Notas</h2><p>Si ya llevaban su lista con estrellas, se puede pegar completa.</p><button className="boton hueco ancho" onClick={() => useIr.getState().cambiar({ t: 'pegar' })}>Pegar una lista</button></section>
    <section><h2>Sonido</h2><button className="boton hueco ancho" aria-pressed={sonido} onClick={() => { poner({ sonido: !sonido }); if (!sonido) setTimeout(() => pegar(2)); }}>{sonido ? 'Con sonido' : 'Sin sonido'}</button></section>
    {puntos.length > 0 && <section><h2>Puntos que agregaste</h2><ul className="simples">{puntos.map((p) => <li key={p.id}><span>{p.tipo === 'mas' ? '+' : '−'} {p.texto}</span>{visitas.some((v) => v.mas.includes(p.id) || v.menos.includes(p.id)) ? <small>En uso</small> : <button className="enlace" onClick={() => poner({ puntos: puntos.filter((x) => x.id !== p.id) })}>Quitar</button>}</li>)}</ul></section>}
    {escondidos.length > 0 && <section><h2>Fuera de la lista</h2><ul className="simples">{escondidos.map((c) => <li key={c.id}><span>{c.nombre} <small>{ocultos[c.id] === 'cerro' ? 'Cerró' : 'No es café'}</small></span><button className="enlace" onClick={() => ocultar(c.id)}>Regresar</button></li>)}</ul></section>}
    <section><h2>De dónde sale la lista</h2><p>{lista ? `${lista.cafes.filter((c) => !c.fuera).length} cafés, revisados el ${fecha(lista.revisado, { day: 'numeric', month: 'long', year: 'numeric' })}. ` : ''}Se actualiza sola cada semana con <a href="https://overturemaps.org" target="_blank" rel="noreferrer">Overture Maps</a> (datos de Meta, Microsoft y Foursquare, licencia CDLA-Permissive 2.0). Las imágenes son las de la página de Facebook o el sitio de cada negocio. El mapa es de <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a>, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>.</p><p className="de">Versión {__VERSION__}</p></section></div>;
}
