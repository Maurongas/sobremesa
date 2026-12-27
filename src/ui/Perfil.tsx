import { useEffect, useMemo, useState } from 'react';
import { ZONAS, type Cafe } from '../lib/datos';
import { descifrar, sacarCodigo, type Compartido } from '../lib/enlace';
import { COLOR, FIGURAS, semilla, type Figura } from '../lib/figuras';
import { useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { estrellas } from '../lib/rubrica';
import { papel, pegar } from '../lib/sonido';
import { compartirLink } from '../lib/compartir';
import { useVivos } from './Cafes';
import { Foto } from './Foto';
import { Cartel, Estrellas, Olas, Rayada, Sub } from './Papel';

export function Perfil() {
  const { vivos, resumen } = useVivos(), { nombre, tapa, visitas, amigos, poner, lista } = useApp(), { abrir, avisar } = useIr(), [edita, ponEdita] = useState(false), [ocupado, pon] = useState(false), color = COLOR[tapa.color] ?? COLOR.azul;
  const fui = vivos.filter((c) => resumen.has(c.id)).sort((a, b) => resumen.get(b.id)!.total - resumen.get(a.id)!.total), prom = fui.length ? fui.reduce((s, c) => s + estrellas(resumen.get(c.id)!.total), 0) / fui.length : 0;
  const compartir = async (que: 'cartel' | 'link') => { if (!nombre.trim()) { ponEdita(true); return avisar('Pon primero tu nombre, para que sepan de quién es.'); } if (que === 'cartel') return abrir({ t: 'compartir' }); if (ocupado) return; pon(true); try { if ((await compartirLink()) === 'copiado') avisar('Link copiado.'); } catch { avisar('No se pudo compartir. Intenta otra vez.'); } pon(false); };
  return <div className="pantalla perfil">
    <header>{nombre.trim() ? <><Cartel como="p" color={color} max={96}>Los cafés de</Cartel><Cartel color={color} max={170}>{nombre.trim()}</Cartel></> : <Cartel color={color} max={148}>Nuestros cafés</Cartel>}<Olas color={color} /></header>
    <div className="retrato"><button onClick={() => ponEdita(!edita)} aria-label="Cambiar nombre y dibujo"><Rayada figura={(FIGURAS.includes(tapa.figura as Figura) ? tapa.figura : 'taza') as Figura} color={color} nivel={lista ? Math.max(0.08, fui.length / Math.max(1, vivos.length)) : 0} /></button>
      <dl><div><dt>Cafés</dt><dd>{fui.length}<small> de {vivos.length}</small></dd></div><div><dt>Visitas</dt><dd>{visitas.length}</dd></div><div><dt>Promedio</dt><dd>{prom ? prom.toFixed(1) : '–'}</dd></div></dl></div>
    {edita && <div className="editor"><label>Nombre<input value={nombre} maxLength={24} onChange={(e) => poner({ nombre: e.target.value })} placeholder="Como quieras que salga en el cartel" /></label><div className="figuras" role="group" aria-label="Dibujo">{FIGURAS.map((f) => <button key={f} aria-pressed={tapa.figura === f} aria-label={f} onClick={() => { pegar(1); poner({ tapa: { ...tapa, figura: f } }); }}><Rayada figura={f} color={color} nivel={0.7} quieta /></button>)}</div><div className="colores" role="group" aria-label="Color">{Object.entries(COLOR).map(([k, v]) => <button key={k} aria-pressed={tapa.color === k} aria-label={k} style={{ background: v }} onClick={() => { papel(); poner({ tapa: { ...tapa, color: k } }); }} />)}</div><button className="boton" onClick={() => ponEdita(false)}>Listo</button></div>}
    {!edita && <div className="par"><button className="boton" onClick={() => void compartir('cartel')}>Subir a Instagram</button><button className="boton hueco" onClick={() => void compartir('link')}>Mandar link</button></div>}
    {fui.length > 0 && <section><h2>Los favoritos</h2><ul className="contactos">{fui.slice(0, 6).map((c) => <li key={c.id} data-cafe={c.id}><button className="celda banda" onClick={() => abrir({ t: 'cafe', id: c.id })}><Foto cafe={c} color letrero /><span className="arriba"><Estrellas valor={estrellas(resumen.get(c.id)!.total)} talla={15} semilla={semilla(c.id) % 50} /></span><Sub>{c.nombre}</Sub></button></li>)}</ul></section>}
    <section><h2>Por zona</h2><dl className="cuenta zonas">{ZONAS.map((z) => { const t = vivos.filter((c) => c.zona === z), n = t.filter((c) => resumen.has(c.id)).length; return t.length > 0 && <div key={z}><dt>{z}</dt><dd><i style={{ width: `${(n / t.length) * 100}%`, background: color }} /><b>{n} de {t.length}</b></dd></div>; })}</dl></section>
    <Amigos amigos={amigos} />
    <button className="enlace pie" onClick={() => abrir({ t: 'ajustes' })}>Ajustes y respaldo</button>
  </div>;
}

function Amigos({ amigos }: { amigos: Compartido[] }) {
  const { poner } = useApp(), cafes = useCafes(), { abrir, avisar } = useIr(), [t, pon] = useState(''), sumar = async (x: string) => {
    const codigo = sacarCodigo(x); if (!codigo) return avisar('Ahí no viene un link de Sobremesa. Pega el mensaje completo.');
    try { const p = await descifrar(codigo, cafes), resto = amigos.filter((a) => a.nombre !== p.nombre); poner({ amigos: [p, ...resto] }); pon(''); pegar(2); abrir({ t: 'amigo', i: 0 }); } catch { avisar('Ese link llegó incompleto. Pide que te lo manden otra vez.'); }
  };
  return <section><h2>Amigos</h2><p className="de">Pega el link que te manden para comparar cafés.</p><form className="pegar-link" onSubmit={(e) => { e.preventDefault(); void sumar(t); }}><input value={t} onChange={(e) => pon(e.target.value)} placeholder="Pega aquí su link" aria-label="Link de un perfil" autoCapitalize="off" autoCorrect="off" /><button className="boton" disabled={!t.trim()}>Ver</button></form>
    {amigos.length > 0 && <ul className="renglones">{amigos.map((a, i) => <li key={a.nombre}><button onClick={() => abrir({ t: 'amigo', i })}><span className="foto"><Rayada figura={(FIGURAS.includes(a.tapa.figura as Figura) ? a.tapa.figura : 'taza') as Figura} color={COLOR[a.tapa.color] ?? COLOR.azul} nivel={0.7} quieta /></span><span><strong>{a.nombre}</strong><small>{a.filas.length} cafés</small></span></button></li>)}</ul>}</section>;
}

const cafeDe = (f: { id: string; nombre?: string; zona?: string }, m: Map<string, Cafe>): Cafe => m.get(f.id) ?? { id: f.id, nombre: f.nombre ?? 'Café que ya no está', lat: 0, lon: 0, zona: f.zona ?? '' };

/** Lo que ambos fueron, lo que le ganan a uno y lo que falta a los dos. */
export function Amigo({ i }: { i: number }) {
  const { amigos, poner, quiero, querer } = useApp(), { vivos, resumen } = useVivos(), { abrir, cerrar } = useIr(), a = amigos[i], m = new Map(vivos.map((c) => [c.id, c])); if (!a) return null;
  const suyos = new Map(a.filas.map((f) => [f.id, f])), ambos = a.filas.filter((f) => resumen.has(f.id)).sort((x, y) => Math.abs(y.total - resumen.get(y.id)!.total) - Math.abs(x.total - resumen.get(x.id)!.total)), solo = a.filas.filter((f) => !resumen.has(f.id)), nadie = vivos.filter((c) => !resumen.has(c.id) && !suyos.has(c.id)), color = COLOR[a.tapa.color] ?? COLOR.azul, los = a.quiero.filter((q) => quiero.includes(q) && m.has(q));
  return <article className="amigo"><Cartel como="p" color={color} max={90}>Los cafés de</Cartel><Cartel color={color} max={150}>{a.nombre}</Cartel><Olas color={color} />
    {nadie.length > 1 && <button className="boton ancho" onClick={() => abrir({ t: 'azar', ids: (los.length > 1 ? los : nadie.map((c) => c.id)) })}>Elegir uno que nadie conoce</button>}
    {ambos.length > 0 && <section><h2>Los dos fueron</h2><ul className="versus">{ambos.map((f) => { const c = cafeDe(f, m), mio = resumen.get(f.id)!; return <li key={f.id}><button onClick={() => abrir({ t: 'cafe', id: c.id })}><strong>{c.nombre}</strong><span><small>Tú</small><Estrellas valor={estrellas(mio.total)} talla={20} semilla={3} /><b>{estrellas(mio.total).toFixed(1)}</b></span><span><small>{a.nombre}</small><Estrellas valor={estrellas(f.total)} talla={20} semilla={8} /><b>{estrellas(f.total).toFixed(1)}</b></span></button></li>; })}</ul></section>}
    {solo.length > 0 && <section><h2>Te lleva ventaja en</h2><ul className="renglones">{solo.map((f) => { const c = cafeDe(f, m), ya = quiero.includes(c.id); return <li key={f.id} className="doble"><button onClick={() => m.has(c.id) && abrir({ t: 'cafe', id: c.id })}><Foto cafe={c} px={120} color /><span><strong>{c.nombre}</strong><span className="fila"><Estrellas valor={estrellas(f.total)} talla={16} semilla={semilla(f.id) % 50} /><b>{estrellas(f.total).toFixed(1)}</b></span></span></button>{m.has(c.id) && <button className="enlace" aria-pressed={ya} onClick={() => { papel(); querer(c.id); }}>{ya ? 'Guardado ✓' : 'Queremos ir'}</button>}</li>; })}</ul></section>}
    <button className="enlace pie peligro" onClick={() => { cerrar(); poner({ amigos: amigos.filter((_, k) => k !== i) }); }}>Quitar a {a.nombre}</button></article>;
}

/** Lo que ve alguien que abre un link: funciona sin instalar nada. */
export function Compartida({ codigo, salir }: { codigo: string; salir: () => void }) {
  const cafes = useCafes(), lista = useApp((e) => e.lista), falla = useApp((e) => e.falla), [p, pon] = useState<Compartido | 'mal'>(), m = useMemo(() => new Map(cafes.map((c) => [c.id, c])), [cafes.length]);
  useEffect(() => { if (lista || falla) void descifrar(codigo, cafes).then(pon, () => pon('mal')); }, [codigo, lista, falla]);
  if (!p) return <div className="pantalla"><div className="vacio"><p>Abriendo el perfil…</p></div></div>; if (p === 'mal') return <div className="pantalla"><div className="vacio"><p>Este link llegó incompleto. Pide que te lo manden otra vez.</p><button className="boton" onClick={salir}>Abrir Sobremesa</button></div></div>;
  const color = COLOR[p.tapa.color] ?? COLOR.azul;
  return <div className="pantalla compartida"><header><Cartel como="p" color={color} max={96}>Los cafés de</Cartel><Cartel color={color} max={170}>{p.nombre}</Cartel><Olas color={color} /></header><p className="de">{p.filas.length} {p.filas.length === 1 ? 'café visitado' : 'cafés visitados'} en Ensenada, del mejor al peor.</p>
    <ul className="contactos">{p.filas.map((f) => { const c = cafeDe(f, m); return <li key={f.id}><div className="celda banda"><Foto cafe={c} color letrero /><span className="arriba"><Estrellas valor={estrellas(f.total)} talla={15} semilla={semilla(f.id) % 50} extra={f.total > 100} /></span><Sub>{c.nombre}</Sub></div></li>; })}</ul>
    <button className="boton ancho" onClick={salir}>Hacer mi registro</button><p className="nota-datos">¿Ya tienes Sobremesa en tu iPhone? Copia este link y pégalo en Perfil, Amigos, para comparar.</p></div>;
}
