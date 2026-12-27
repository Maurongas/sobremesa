import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AVES, NOMBRE_AVE, type Ave } from '../lib/aves';
import { compartirLink } from '../lib/compartir';
import { fecha, ZONAS, type Cafe } from '../lib/datos';
import { descifrar, sacarCodigo, type Compartido } from '../lib/enlace';
import { COLOR, FIGURAS, semilla, type Figura } from '../lib/figuras';
import { achicar, ponerFoto, useApp, useCafes, useFoto } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { CRITERIOS, estrellas } from '../lib/rubrica';
import { papel, pegar } from '../lib/sonido';
import { RESORTE } from '../lib/vuelo';
import { Cameo, Pajaro } from './Aves';
import { Celda, useVivos } from './Cafes';
import { Pegadas, Sello } from './Estampas';
import { Cartel, Poster, Rayada } from './Papel';
import { Podio, Renglon, type Puesto } from './Podio';

const figuraDe = (f: string) => (FIGURAS.includes(f as Figura) ? f : 'taza') as Figura;
/** La foto recortada como calcomanía, con su ave parada encima. Sin foto, el dibujo. */
const Retrato = ({ src, figura, color, ave, nivel = 0.8 }: { src?: string; figura: string; color: string; ave?: Ave; nivel?: number }) => <span className="retrato" style={{ '--c': color } as CSSProperties}><span className={`cara ${src ? '' : 'dibujo'}`}>{src ? <img src={src} alt="" /> : <Rayada figura={figuraDe(figura)} color={color} nivel={nivel} quieta />}</span>{ave && <Cameo ave={ave} talla={74} />}</span>;
const Datos = ({ l }: { l: [string, ReactNode][] }) => <dl className="datos">{l.map(([t, d]) => <div key={t}><dd>{d}</dd><dt>{t}</dt></div>)}</dl>;

export function Perfil() {
  const { vivos, resumen } = useVivos(), { nombre, tapa, visitas, amigos, estampas, cara, frase, ave, poner, lista } = useApp(), { abrir, avisar } = useIr(), [edita, ponEdita] = useState(false), [ocupado, pon] = useState(false), color = COLOR[tapa.color] ?? COLOR.azul, yo = useFoto(cara ? 'yo' : undefined), elegir = useRef<HTMLInputElement>(null);
  const fui = vivos.filter((c) => resumen.has(c.id)).sort((a, b) => resumen.get(b.id)!.total - resumen.get(a.id)!.total), prom = fui.length ? fui.reduce((s, c) => s + estrellas(resumen.get(c.id)!.total), 0) / fui.length : 0;
  const compartir = async (que: 'cartel' | 'link') => { if (!nombre.trim()) { ponEdita(true); return avisar('Pon primero tu nombre, para que sepan de quién es.'); } if (que === 'cartel') return abrir({ t: 'compartir' }); if (ocupado) return; pon(true); try { if ((await compartirLink()) === 'copiado') avisar('Link copiado.'); } catch { avisar('No se pudo compartir. Intenta otra vez.'); } pon(false); };
  return <div className="pantalla perfil">
    <Poster color={color} semilla={11}>{nombre.trim() ? <><Cartel como="p" color="#fff" max={86}>Los cafés de</Cartel><Cartel color="#fff" max={170}>{nombre.trim()}</Cartel></> : <Cartel color="#fff" max={148}>Nuestros cafés</Cartel>}</Poster>
    <div className="yo"><button onClick={() => elegir.current?.click()} aria-label={cara ? 'Cambiar tu foto' : 'Poner tu foto'}><Retrato src={yo} figura={tapa.figura} color={color} nivel={lista ? Math.max(0.12, fui.length / Math.max(1, vivos.length)) : 0} />{!cara && <span className="tirita tufoto">+ Tu foto</span>}</button><span className="posa"><Cameo ave={ave} talla={74} /></span>
      <div>{frase.trim() && <p className="postit">{frase.trim()}</p>}<button className="enlace" aria-expanded={edita} onClick={() => ponEdita(!edita)}>{edita ? 'Listo' : frase.trim() ? 'Editar perfil' : 'Hacerlo más tuyo'}</button></div></div>
    <input ref={elegir} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) try { await ponerFoto('yo', await achicar(f, 900)); poner({ cara: Date.now() }); pegar(3); } catch { avisar('Esa foto no se pudo abrir. Prueba con otra.'); } }} />
    {edita && <motion.div className="editor" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}><label>Nombre<input value={nombre} maxLength={24} onChange={(e) => poner({ nombre: e.target.value })} placeholder="Como quieras que salga en el cartel" /></label><label>Una frase<input value={frase} maxLength={60} onChange={(e) => poner({ frase: e.target.value })} placeholder="Tu café de siempre, tu regla, lo que sea" /></label>
      <div role="group" aria-label="Tu ave"><h2>Tu ave</h2><div className="aves">{AVES.map((a) => <button key={a} aria-pressed={ave === a} aria-label={NOMBRE_AVE[a]} onClick={() => { pegar(1); poner({ ave: a }); }}><Pajaro ave={a} talla={50} /></button>)}</div><p className="de">{NOMBRE_AVE[ave]}</p></div>
      <div role="group" aria-label="Tu color"><h2>Tu color</h2><div className="colores">{Object.entries(COLOR).map(([k, v]) => <button key={k} aria-pressed={tapa.color === k} aria-label={k} style={{ background: v }} onClick={() => { papel(); poner({ tapa: { ...tapa, color: k } }); }} />)}</div></div>
      {cara ? <button className="enlace peligro" onClick={() => { void ponerFoto('yo'); poner({ cara: 0 }); }}>Quitar mi foto</button> : <div role="group" aria-label="Tu dibujo"><h2>Tu dibujo</h2><div className="figuras">{FIGURAS.map((f) => <button key={f} aria-pressed={tapa.figura === f} aria-label={f} onClick={() => { pegar(1); poner({ tapa: { ...tapa, figura: f } }); }}><Rayada figura={f} color={color} nivel={0.7} quieta /></button>)}</div></div>}</motion.div>}
    <Datos l={[['cafés', <>{fui.length}<small> de {vivos.length}</small></>], [visitas.length === 1 ? 'visita' : 'visitas', visitas.length], ['promedio', prom ? prom.toFixed(1) : '–']]} />
    <div className="par"><button className="boton" onClick={() => void compartir('link')}>Mandar mi página</button><button className="boton hueco" onClick={() => void compartir('cartel')}>Subir a Instagram</button></div>
    <section><h2>Mis estampas</h2>{!estampas.length && <p className="de">Para decir lo que las estrellas no dicen. Dibújalas tú o usa un emoji.</p>}<div className="album"><button className="nueva" onClick={() => abrir({ t: 'estampa' })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg><span>{estampas.length ? 'Otra' : 'Hacer la primera'}</span></button>{estampas.map((e) => { const n = fui.filter((c) => resumen.get(c.id)!.estampas.includes(e.id)).length; return <button key={e.id} className="estampa" onClick={() => abrir({ t: 'estampa', id: e.id })} aria-label={`${e.texto || 'Estampa'}, en ${n}. Editar`}><Sello e={e} talla={62} texto /><small>{n ? `en ${n}` : 'sin usar'}</small></button>; })}</div></section>
    {fui.length > 0 && <section><h2>Los favoritos</h2><ul className="contactos">{fui.slice(0, 6).map((c) => <Celda key={c.id} c={c} r={resumen.get(c.id)} />)}</ul></section>}
    <section><h2>Por zona</h2><dl className="cuenta zonas">{ZONAS.map((z) => { const t = vivos.filter((c) => c.zona === z), n = t.filter((c) => resumen.has(c.id)).length; return t.length > 0 && <div key={z}><dt>{z}</dt><dd><i style={{ width: `${(n / t.length) * 100}%`, background: color }} /><b>{n} de {t.length}</b></dd></div>; })}</dl></section>
    <Amigos amigos={amigos} />
    <button className="enlace pie" onClick={() => abrir({ t: 'ajustes' })}>Ajustes y respaldo</button>
  </div>;
}

const caraDe = (p: Compartido) => (p.cara ? `data:image/jpeg;base64,${p.cara}` : undefined);
function Amigos({ amigos }: { amigos: Compartido[] }) {
  const { poner } = useApp(), cafes = useCafes(), { abrir, avisar } = useIr(), [t, pon] = useState(''), sumar = async (x: string) => {
    const codigo = sacarCodigo(x); if (!codigo) return avisar('Ahí no viene un link de Sobremesa. Pega el mensaje completo.');
    try { const p = await descifrar(codigo, cafes), resto = amigos.filter((a) => a.nombre !== p.nombre); poner({ amigos: [p, ...resto] }); pon(''); pegar(2); abrir({ t: 'amigo', i: 0 }); } catch { avisar('Ese link llegó incompleto. Pide que te lo manden otra vez.'); }
  };
  return <section><h2>Amigos</h2><p className="de">Pega el link que te manden para ver su página y comparar.</p><form className="pegar-link" onSubmit={(e) => { e.preventDefault(); void sumar(t); }}><input value={t} onChange={(e) => pon(e.target.value)} placeholder="Pega aquí su link" aria-label="Link de un perfil" autoCapitalize="off" autoCorrect="off" /><button className="boton" disabled={!t.trim()}>Ver</button></form>
    {amigos.length > 0 && <ul className="bola">{amigos.map((a, i) => <li key={a.nombre}><button onClick={() => abrir({ t: 'amigo', i })}><Retrato src={caraDe(a)} figura={a.tapa.figura} color={COLOR[a.tapa.color] ?? COLOR.azul} /><strong>{a.nombre}</strong><small>{a.filas.length} cafés</small></button></li>)}</ul>}</section>;
}

const cafeDe = (f: { id: string; nombre?: string; zona?: string }, m: Map<string, Cafe>): Cafe => m.get(f.id) ?? { id: f.id, nombre: f.nombre ?? 'Café que ya no está', lat: 0, lon: 0, zona: f.zona ?? '' };
type Fila = Compartido['filas'][number];
/** La página de alguien: su color, su foto, su ave, sus estampas y sus cafés. Se ve igual en un link que entre amigos; entre amigos además se compara. */
function Vitrina({ p, m, mio }: { p: Compartido; m: Map<string, Cafe>; mio?: ReturnType<typeof useVivos>['resumen'] }) {
  const color = COLOR[p.tapa.color] ?? COLOR.azul, { quiero, querer } = useApp(), abrir = useIr((s) => s.abrir), [solo, ponSolo] = useState(''), [cual, ponCual] = useState<'todos' | 'ambos' | 'suyos'>('todos'), [abierta, ponAbierta] = useState(''), est = p.estampas ?? [];
  const ambos = mio ? p.filas.filter((f) => mio.has(f.id)) : [], base = cual === 'ambos' ? ambos : cual === 'suyos' ? p.filas.filter((f) => !mio?.has(f.id)) : p.filas, l = base.filter((f) => !solo || f.estampas?.includes(solo)), top = l.length >= 3 ? 3 : Math.min(1, l.length), puesto = (f: Fila): Puesto => ({ c: cafeDe(f, m), total: f.total, estampas: f.estampas ?? [] }), prom = p.filas.length ? p.filas.reduce((s, f) => s + estrellas(f.total), 0) / p.filas.length : 0, van = p.quiero.flatMap((q) => m.get(q) ?? []).slice(0, 12);
  const toca = (c: Cafe) => ponAbierta(abierta === c.id ? '' : c.id), detalle = (f: Fila) => { const c = cafeDe(f, m), mia = mio?.get(f.id), ya = quiero.includes(c.id); return <motion.div className="abierta" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} transition={RESORTE}>
    {(f.estampas?.length ?? 0) > 0 && <Pegadas ids={f.estampas!} talla={38} texto de={est} />}{Object.keys(f.notas).length > 0 && <dl className="cuenta">{CRITERIOS.map((k) => { const n = f.notas[k.clave]; return n ? <div key={k.clave}><dt>{k.nombre}</dt><dd><i style={{ width: `${n * 20}%`, background: COLOR[k.color] }} /><b>{n % 1 ? n.toFixed(1) : n}</b></dd></div> : null; })}</dl>}
    {mia && <p className="de">Tú le pusiste <span>{estrellas(mia.total).toFixed(1)}</span></p>}<div className="acciones">{mio ? <>{m.has(c.id) && <button className="enlace" onClick={() => abrir({ t: 'cafe', id: c.id })}>Ver el café</button>}{!mia && m.has(c.id) && <button className="enlace" aria-pressed={ya} onClick={() => { papel(); querer(c.id); }}>{ya ? 'Queremos ir ✓' : 'Queremos ir'}</button>}</> : <a className="enlace" target="_blank" rel="noreferrer" href={`https://maps.apple.com/?q=${encodeURIComponent(`${c.nombre} Ensenada`)}${c.lat ? `&ll=${c.lat},${c.lon}` : ''}`}>Cómo llegar</a>}</div></motion.div>; };
  const deTop = l.slice(0, top).find((f) => cafeDe(f, m).id === abierta);
  return <><Poster color={color} semilla={(semilla(p.nombre) % 40) + 1} className="tapa"><Cartel como="p" color="#fff" max={86}>Los cafés de</Cartel><Cartel color="#fff" max={170}>{p.nombre}</Cartel></Poster>
    <div className="yo"><Retrato src={caraDe(p)} figura={p.tapa.figura} color={color} ave={p.ave ?? AVES[semilla(p.nombre) % AVES.length]} /><div>{p.frase && <p className="postit">{p.frase}</p>}{p.dia && <p className="de">Hasta el {fecha(p.dia, { day: 'numeric', month: 'long' })}</p>}</div></div>
    <Datos l={[[p.filas.length === 1 ? 'café' : 'cafés', p.filas.length], ['promedio', prom ? prom.toFixed(1) : '–'], mio ? ['en común', ambos.length] : ['por ir', p.quiero.length]]} />
    {est.length > 0 && <section className="suyas"><h2>Sus estampas</h2><div className="planilla filtra" role="group" aria-label="Ver por estampa">{est.map((e) => <button key={e.id} className="estampa" aria-pressed={solo === e.id} onClick={() => { papel(); ponSolo(solo === e.id ? '' : e.id); }}><Sello e={e} talla={50} texto /></button>)}</div></section>}
    {mio && ambos.length > 0 && ambos.length < p.filas.length && <div className="lados" role="tablist" aria-label="Cuáles ver">{([['todos', 'Todos'], ['ambos', 'Los dos fuimos'], ['suyos', 'Me falta ir']] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={cual === k} onClick={() => ponCual(k)}>{t}{cual === k && <motion.i layoutId="cual" transition={RESORTE} />}</button>)}</div>}
    <Podio l={l.slice(0, top).map(puesto)} abrir={toca} de={est} />{deTop && <div className="deltop"><h2>{cafeDe(deTop, m).nombre}</h2>{detalle(deTop)}</div>}
    <ol className="ranking" start={top + 1}>{l.slice(top).map((f, i) => <li key={f.id}><Renglon n={i + top + 1} p={puesto(f)} abrir={toca} de={est} junto={abierta === cafeDe(f, m).id && detalle(f)} /></li>)}</ol>
    {van.length > 0 && <section><h2>Quiere ir a</h2><p className="antojos">{van.map((c) => <span key={c.id}>{c.nombre}</span>)}</p></section>}</>;
}

/** La página de un amigo, comparada con la propia. */
export function Amigo({ i }: { i: number }) {
  const { amigos, poner, quiero } = useApp(), { vivos, resumen } = useVivos(), cafes = useCafes(), { abrir, cerrar } = useIr(), a = amigos[i], m = useMemo(() => new Map(cafes.map((c) => [c.id, c])), [cafes]); if (!a) return null;
  const suyos = new Set(a.filas.map((f) => f.id)), nadie = vivos.filter((c) => !resumen.has(c.id) && !suyos.has(c.id)), los = a.quiero.filter((q) => quiero.includes(q) && m.has(q));
  return <article className="amigo"><Vitrina p={a} m={m} mio={resumen} />
    {nadie.length > 1 && <button className="boton ancho" onClick={() => abrir({ t: 'azar', ids: (los.length > 1 ? los : nadie.map((c) => c.id)) })}>Elegir uno que nadie conoce</button>}
    <button className="enlace pie peligro" onClick={() => { cerrar(); poner({ amigos: amigos.filter((_, k) => k !== i) }); }}>Quitar a {a.nombre}</button></article>;
}

/** Lo que ve alguien que abre un link: funciona sin instalar nada. */
export function Compartida({ codigo, salir }: { codigo: string; salir: () => void }) {
  const cafes = useCafes(), lista = useApp((e) => e.lista), falla = useApp((e) => e.falla), [p, pon] = useState<Compartido | 'mal'>(), m = useMemo(() => new Map(cafes.map((c) => [c.id, c])), [cafes]);
  useEffect(() => { if (lista || falla) void descifrar(codigo, cafes).then(pon, () => pon('mal')); }, [codigo, lista, falla]);
  if (!p) return <div className="pantalla"><div className="vacio"><p>Abriendo la página…</p></div></div>; if (p === 'mal') return <div className="pantalla"><div className="vacio"><p>Este link llegó incompleto. Pide que te lo manden otra vez.</p><button className="boton" onClick={salir}>Abrir Sobremesa</button></div></div>;
  return <div className="pantalla compartida"><Vitrina p={p} m={m} />
    <button className="boton ancho" onClick={salir}>Hacer mi página</button><p className="nota-datos">¿Ya tienes Sobremesa en tu iPhone? Copia este link y pégalo en Perfil, Amigos, para comparar.</p></div>;
}
