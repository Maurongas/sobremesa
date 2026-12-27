import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { AVES } from '../lib/aves';
import { fecha, imagen, porConfirmar, sacarIg, type Cafe } from '../lib/datos';
import { COLOR, semilla, tintaDe } from '../lib/figuras';
import { useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { contar, CRITERIOS, decir, estrellas, MAS, MENOS, resumir, totalDe, type Visita } from '../lib/rubrica';
import { papel, pegar } from '../lib/sonido';
import { useVuelo } from '../lib/vuelo';
import { Cameo } from './Aves';
import { Pegadas, Planilla } from './Estampas';
import { Foto } from './Foto';
import { Estrellas, NombreCartel, Poster, Sub } from './Papel';

const abierto = (u: string) => ({ href: u, target: '_blank', rel: 'noreferrer' });
export const enlaces = (c: Cafe): [string, string][] => {
  const q = encodeURIComponent(c.nombre), donde = c.lat ? `&ll=${c.lat},${c.lon}` : '';
  return [['Cómo llegar', `https://maps.apple.com/?q=${q}${donde}`], ['Fotos en Google', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.nombre} ${c.dir ?? ''} Ensenada`)}`],
    ...(c.fb ? [['Facebook', `https://www.facebook.com/${c.fb}`]] : []), ...(c.web && /^https?:/.test(c.web) ? [['Su página', c.web]] : []), ...(c.tel ? [['Llamar', `tel:${c.tel}`]] : [])] as [string, string][];
};

/** Las fotos que el café sube, en vivo: es el cuadro oficial de Instagram, no se guarda nada. */
function Insta({ c }: { c: Cafe }) {
  const { igs, poner } = useApp(), avisar = useIr((s) => s.avisar), [ya, ponYa] = useState(false), [escribe, ponEscribe] = useState(false), [t, ponT] = useState('');
  useEffect(() => { const r = setTimeout(() => ponYa(true), 420); return () => clearTimeout(r); }, [c.ig]);
  const guardar = () => { const u = sacarIg(t.includes('/') || t.trim().startsWith('@') ? t : `@${t.trim()}`); if (!u) return avisar('Pega el link de su perfil o escribe su usuario.'); poner({ igs: { ...igs, [c.id]: u } }); pegar(2); ponEscribe(false); ponT(''); };
  const forma = <form className="pegar-link" onSubmit={(e) => { e.preventDefault(); guardar(); }}><input autoFocus value={t} onChange={(e) => ponT(e.target.value)} placeholder="@usuario o su link" aria-label={`Instagram de ${c.nombre}`} autoCapitalize="off" autoCorrect="off" spellCheck={false} /><button className="boton" disabled={!t.trim()}>Poner</button></form>;
  if (!c.ig) return <section className="insta"><h2>Su Instagram</h2>{escribe ? <>{forma}<a className="enlace" {...abierto(`https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com ${c.nombre} Ensenada`)}`)}>Buscarlo</a></> : <button className="boton hueco ancho" onClick={() => ponEscribe(true)}>Ponerlo para ver sus fotos</button>}</section>;
  return <section className="insta"><h2>Su Instagram</h2><div className="cuadro-ig">{ya && <iframe key={c.ig} src={`https://www.instagram.com/${c.ig}/embed/`} title={`Fotos de ${c.nombre} en Instagram`} loading="lazy" scrolling="no" allow="encrypted-media" />}</div>
    <div className="acciones"><a className="enlace" {...abierto(`https://www.instagram.com/${c.ig}/`)}>Abrir @{c.ig}</a><button className="enlace" onClick={() => ponEscribe(!escribe)}>No es este</button></div>{escribe && forma}</section>;
}

export function Ficha({ id }: { id: string }) {
  const c = useCafes().find((x) => x.id === id), { visitas, quiero, ocultos, confirmados, querer, ocultar, poner, visitar } = useApp(), { abrir, cerrar, avisar } = useIr(), [pega, ponPega] = useState(false), vuela = useRef<HTMLSpanElement>(null); useVuelo(vuela, id);
  if (!c) return <div className="vacio"><p>Este café ya no está en la lista.</p></div>;
  const suyas = visitas.filter((v) => v.cafe === id), r = resumir(suyas), color = tintaDe(id), ya = quiero.includes(id), ultima = suyas[0], solo = suyas.every((v) => v.directa != null), dudoso = porConfirmar(c) && !confirmados.includes(id), sinFoto = !suyas.some((v) => v.foto) && !imagen(c, 720), s = semilla(id);
  const quitar = (por: 'cerro' | 'no') => { papel(); ocultar(id, por); cerrar(); avisar(`${c.nombre} ya no sale en la lista. Lo recuperas en Perfil, Ajustes.`); };
  return <article className="ficha">
    <Poster color={color} semilla={(s % 40) + 1} className="tapa" ave={s % 3 === 0 && <Cameo ave={AVES[s % AVES.length]} talla={66} />}><NombreCartel nombre={c.nombre} color="#fff" max={112} /></Poster>
    <div className={`montada impresa ${sinFoto ? 'sinfoto' : ''}`} style={{ '--g': `${(s % 5) - 2}deg` } as CSSProperties}><span ref={vuela} className="vuela"><Foto cafe={c} px={720} color={!!r} prisa /></span><Sub className="grande">{c.dir ? `${c.dir}, ${c.zona}` : c.zona}</Sub></div>
    {r && <div className="veredicto"><Estrellas valor={estrellas(r.total)} talla={52} semilla={s % 50} extra={r.total > 100} /><p className="numero">{estrellas(r.total).toFixed(1)}</p><p>{solo ? 'Entró solo con estrellas' : `${decir(r.total)}, ${r.veces === 1 ? 'con una visita' : `en ${r.veces} visitas`}`}{r.cuentan < r.veces && r.cuentan > 0 ? `, ${r.veces - r.cuentan} no cuenta${r.veces - r.cuentan > 1 ? 'n' : ''}` : ''}</p>
      <div className="pegadas"><Pegadas ids={r.estampas} talla={48} texto /><button className="mas-estampa" aria-expanded={pega} onClick={() => ponPega(!pega)}>{pega ? 'Listo' : r.estampas.length ? '+' : '+ Estampa'}<span className="solo-voz"> Pegar una estampa</span></button></div>{pega && <Planilla puestas={ultima.estampas ?? []} cambiar={(estampas) => void visitar({ ...useApp.getState().visitas.find((v) => v.id === ultima.id)!, estampas })} />}</div>}
    {c.fuera && <p className="nota-datos">{c.cerro ? 'Este café cerró. Tus visitas se quedan en el registro.' : `Dejó de aparecer en los mapas el ${fecha(c.fuera)}. Puede que haya cerrado.`}</p>}
    {dudoso && !c.fuera && <div className="aviso-serio"><p>Sale en algún mapa, pero no pudimos comprobar que siga abierto.</p><div className="par"><button className="boton" onClick={() => { pegar(2); poner({ confirmados: [...confirmados, id] }); avisar(`${c.nombre} ya sale en la lista.`); }}>Sigue abierto</button><button className="boton hueco" onClick={() => quitar('cerro')}>Ya cerró</button></div></div>}
    <div className="par">{!r ? <><button className="boton" onClick={() => abrir({ t: 'calificar', id })}>Calificar</button><button className={`boton hueco ${ya ? 'puesto' : ''}`} aria-pressed={ya} onClick={() => { papel(); querer(id); }}>{ya ? 'Queremos ir ✓' : 'Queremos ir'}</button></>
      : <><button className="boton" onClick={() => abrir({ t: 'calificar', id, visita: ultima.id, cero: true })}>{solo ? 'Calificarlo' : 'Calificar de cero'}</button>{!solo && <button className="boton hueco" onClick={() => abrir({ t: 'calificar', id })}>Fuimos otra vez</button>}</>}</div>
    {r && Object.keys(r.notas).length > 0 && <dl className="cuenta">{CRITERIOS.map((k) => { const n = r.notas[k.clave]; return <div key={k.clave}><dt>{k.nombre}</dt><dd>{n == null ? <span className="nada">No aplicó</span> : <><i style={{ width: `${n * 20}%`, background: COLOR[k.color] }} /><b>{n % 1 ? n.toFixed(1) : n}</b></>}</dd></div>; })}</dl>}
    {suyas.length > 0 && <section><h2>{suyas.length === 1 ? 'La visita' : 'Las visitas'}</h2>{suyas.map((v) => <Visitada key={v.id} v={v} c={c} />)}</section>}
    <Insta c={c} />
    <nav className="ligas" aria-label="Enlaces">{enlaces(c).map(([t, u]) => <a key={t} {...abierto(u)}>{t}</a>)}</nav>
    {!r && !c.mio && !ocultos[id] && !dudoso && <div className="par juntos"><button className="enlace" onClick={() => quitar('cerro')}>Ya cerró</button><button className="enlace" onClick={() => quitar('no')}>No es un café</button></div>}
  </article>;
}

export function Visitada({ v, c, conNombre }: { v: Visita; c: Cafe; conNombre?: boolean }) {
  const { abrir } = useIr(), { borrar, puntos } = useApp(), [mas, ver] = useState(false), t = totalDe(v), k = contar(v.notas, v.mas.length, v.menos.length), [seguro, ponSeguro] = useState(false);
  const nombres = (ids: string[], lista: { id: string; texto: string }[]) => ids.map((i) => lista.find((p) => p.id === i)?.texto).filter(Boolean).join(', ');
  return <div data-cafe={conNombre ? c.id : undefined} className={`visita ${conNombre ? 'con-nombre' : ''}`}>
    {(conNombre || v.foto) && <button className="mini" onClick={() => abrir({ t: 'cafe', id: c.id })} aria-label={`Abrir ${c.nombre}`} tabIndex={conNombre ? 0 : -1}><Foto cafe={c} visita={v.foto ? v.id : undefined} color px={240} /></button>}
    <div className="que"><button className="cabeza" aria-expanded={mas} onClick={() => ver(!mas)}>{conNombre && <strong>{c.nombre}</strong>}<span>{!v.fecha ? 'De la lista de antes' : fecha(v.fecha, { weekday: 'short', day: 'numeric', month: 'short', ...(v.fecha.slice(0, 4) !== String(new Date().getFullYear()) && { year: 'numeric' }) })}</span><span className="fila"><Estrellas valor={estrellas(t)} talla={21} semilla={v.creada % 50} extra={t > 100} /><b>{estrellas(t).toFixed(1)}</b></span></button>
      {v.raro && <p className="raro">Día raro: {v.raro.toLowerCase()}. No cuenta para el promedio.</p>}
      {(v.estampas?.length ?? 0) > 0 && <Pegadas ids={v.estampas!} talla={36} texto />}
      {v.nota && <p className="postit" style={{ rotate: `${(v.creada % 5) - 2}deg` }}>{v.nota}</p>}
      {mas && <div className="detalle"><p>{v.directa != null ? 'Solo trae estrellas. Califícalo para que cuente con la rúbrica.' : k.partes.filter((p) => p.nota).map((p) => `${CRITERIOS.find((x) => x.clave === p.clave)!.nombre} ${p.nota}/5`).join(', ')}</p>{v.mas.length > 0 && <p>+{k.mas}: {nombres(v.mas, listaDe(puntos, 'mas'))}</p>}{v.menos.length > 0 && <p>−{k.menos}: {nombres(v.menos, listaDe(puntos, 'menos'))}</p>}
        <div className="acciones"><button className="enlace peligro" onClick={() => (seguro ? void borrar(v.id) : ponSeguro(true))}>{seguro ? '¿Borrarla? Toca otra vez' : 'Borrar esta visita'}</button></div></div>}
      <div className="acciones"><button className="enlace" onClick={() => abrir({ t: 'calificar', id: c.id, visita: v.id, cero: v.directa != null })}>{v.directa != null ? 'Calificar' : 'Cambiar'}</button><button className="enlace" onClick={() => abrir({ t: 'compartir', visita: v.id })}>Compartir</button></div>
    </div>
  </div>;
}
const listaDe = (p: { id: string; texto: string; tipo: string }[], tipo: 'mas' | 'menos') => [...(tipo === 'mas' ? MAS : MENOS), ...p.filter((x) => x.tipo === tipo)];
