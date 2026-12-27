import { useRef, useState } from 'react';
import { fecha, porConfirmar, type Cafe } from '../lib/datos';
import { COLOR, semilla } from '../lib/figuras';
import { useApp, useCafes } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { contar, CRITERIOS, estrellas, MAS, MENOS, resumir, totalDe, type Visita } from '../lib/rubrica';
import { papel } from '../lib/sonido';
import { useVuelo } from '../lib/vuelo';
import { Foto } from './Foto';
import { Estrellas, NombreCartel, Sub } from './Papel';

const abierto = (u: string) => ({ href: u, target: '_blank', rel: 'noreferrer' });
export const enlaces = (c: Cafe): [string, string][] => {
  const q = encodeURIComponent(c.nombre), donde = c.lat ? `&ll=${c.lat},${c.lon}` : '';
  return [['Cómo llegar', `https://maps.apple.com/?q=${q}${donde}`], ['Fotos en Google', `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.nombre} ${c.dir ?? ''} Ensenada`)}`],
    ...(c.ig ? [['Instagram', `https://www.instagram.com/${c.ig}/`]] : []), ...(c.fb ? [['Facebook', `https://www.facebook.com/${c.fb}`]] : []), ...(c.web && /^https?:/.test(c.web) ? [['Su página', c.web]] : []), ...(c.tel ? [['Llamar', `tel:${c.tel}`]] : [])] as [string, string][];
};

export function Ficha({ id }: { id: string }) {
  const c = useCafes().find((x) => x.id === id), { visitas, quiero, ocultos, querer, ocultar } = useApp(), { abrir, cerrar, avisar } = useIr(), [duda, ponDuda] = useState(false), vuela = useRef<HTMLSpanElement>(null); useVuelo(vuela, id);
  if (!c) return <div className="vacio"><p>Este café ya no está en la lista.</p></div>;
  const suyas = visitas.filter((v) => v.cafe === id), r = resumir(suyas), color = [COLOR.rojo, COLOR.azul, COLOR.verde][semilla(id) % 3], ya = quiero.includes(id);
  const quitar = (por: 'cerro' | 'no') => { ocultar(id, por); cerrar(); avisar(`${c.nombre} ya no sale en la lista. Lo recuperas en Perfil, Ajustes.`); };
  return <article className="ficha">
    <NombreCartel nombre={c.nombre} color={color} />
    <div className="montada"><span ref={vuela} className="vuela"><Foto cafe={c} px={720} color={!!r} prisa /></span><Sub className="grande">{c.dir ? `${c.dir}, ${c.zona}` : c.zona}</Sub></div>
    {r ? <div className="veredicto"><Estrellas valor={estrellas(r.total)} talla={52} semilla={semilla(id) % 50} extra={r.total > 100} /><p><b>{estrellas(r.total).toFixed(1)}</b> {r.veces === 1 ? 'con una visita' : `en ${r.veces} visitas`}{r.cuentan < r.veces && r.cuentan > 0 ? `, ${r.veces - r.cuentan} no cuenta${r.veces - r.cuentan > 1 ? 'n' : ''}` : ''}</p></div>
      : porConfirmar(c) ? <p className="nota-datos">Hay poca información de este lugar. Confirma que siga abierto antes de ir.</p> : null}
    {c.fuera && <p className="nota-datos">Dejó de aparecer en los mapas el {fecha(c.fuera)}. Puede que haya cerrado.</p>}
    <div className="par"><button className="boton" onClick={() => abrir({ t: 'calificar', id, visita: suyas.every((v) => v.directa != null) ? suyas[0]?.id : undefined })}>{r && suyas.some((v) => v.directa == null) ? 'Calificar otra visita' : 'Calificar'}</button>{!r && <button className={`boton hueco ${ya ? 'puesto' : ''}`} aria-pressed={ya} onClick={() => { papel(); querer(id); }}>{ya ? 'Queremos ir ✓' : 'Queremos ir'}</button>}</div>
    {r && Object.keys(r.notas).length > 0 && <dl className="cuenta">{CRITERIOS.map((k) => { const n = r.notas[k.clave]; return <div key={k.clave}><dt>{k.nombre}</dt><dd>{n == null ? <span className="nada">No aplicó</span> : <><i style={{ width: `${n * 20}%`, background: COLOR[k.color] }} /><b>{n % 1 ? n.toFixed(1) : n}</b></>}</dd></div>; })}</dl>}
    {suyas.length > 0 && <section><h2>Visitas</h2>{suyas.map((v) => <Visitada key={v.id} v={v} c={c} />)}</section>}
    <nav className="ligas" aria-label="Enlaces">{enlaces(c).map(([t, u]) => <a key={t} {...abierto(u)}>{t}</a>)}</nav>
    {!r && !c.mio && !ocultos[id] && (duda ? <div className="par"><button className="boton hueco" onClick={() => quitar('cerro')}>Ya cerró</button><button className="boton hueco" onClick={() => quitar('no')}>No es un café</button></div> : <button className="enlace pie" onClick={() => ponDuda(true)}>Quitarlo de la lista</button>)}
  </article>;
}

export function Visitada({ v, c, conNombre }: { v: Visita; c: Cafe; conNombre?: boolean }) {
  const { abrir } = useIr(), { borrar, puntos } = useApp(), [mas, ver] = useState(false), t = totalDe(v), k = contar(v.notas, v.mas.length, v.menos.length), [seguro, ponSeguro] = useState(false);
  const nombres = (ids: string[], lista: { id: string; texto: string }[]) => ids.map((i) => lista.find((p) => p.id === i)?.texto).filter(Boolean).join(', ');
  return <div data-cafe={conNombre ? c.id : undefined} className={`visita ${conNombre ? 'con-nombre' : ''}`}>
    {(conNombre || v.foto) && <button className="mini" onClick={() => abrir({ t: 'cafe', id: c.id })} aria-label={`Abrir ${c.nombre}`} tabIndex={conNombre ? 0 : -1}><Foto cafe={c} visita={v.foto ? v.id : undefined} color px={240} /></button>}
    <div className="que"><button className="cabeza" aria-expanded={mas} onClick={() => ver(!mas)}>{conNombre && <strong>{c.nombre}</strong>}<span>{!v.fecha ? 'De la lista de antes' : fecha(v.fecha, { weekday: 'short', day: 'numeric', month: 'short', ...(v.fecha.slice(0, 4) !== String(new Date().getFullYear()) && { year: 'numeric' }) })}</span><span className="fila"><Estrellas valor={estrellas(t)} talla={21} semilla={v.creada % 50} extra={t > 100} /><b>{estrellas(t).toFixed(1)}</b></span></button>
      {v.raro && <p className="raro">Día raro: {v.raro.toLowerCase()}. No cuenta para el promedio.</p>}
      {v.nota && <p className="postit" style={{ rotate: `${(v.creada % 5) - 2}deg` }}>{v.nota}</p>}
      {mas && <div className="detalle"><p>{v.directa != null ? 'Solo trae estrellas. Califícalo para que cuente con la rúbrica.' : k.partes.filter((p) => p.nota).map((p) => `${CRITERIOS.find((x) => x.clave === p.clave)!.nombre} ${p.nota}/5`).join(', ')}</p>{v.mas.length > 0 && <p>+{k.mas}: {nombres(v.mas, listaDe(puntos, 'mas'))}</p>}{v.menos.length > 0 && <p>−{k.menos}: {nombres(v.menos, listaDe(puntos, 'menos'))}</p>}
        <div className="acciones"><button className="enlace" onClick={() => abrir({ t: 'compartir', visita: v.id })}>Compartir</button><button className="enlace" onClick={() => abrir({ t: 'calificar', id: c.id, visita: v.id })}>{v.directa != null ? 'Calificar' : 'Cambiar'}</button><button className="enlace peligro" onClick={() => (seguro ? void borrar(v.id) : ponSeguro(true))}>{seguro ? '¿Borrarla? Toca otra vez' : 'Borrar'}</button></div></div>}
    </div>
  </div>;
}
const listaDe = (p: { id: string; texto: string; tipo: string }[], tipo: 'mas' | 'menos') => [...(tipo === 'mas' ? MAS : MENOS), ...p.filter((x) => x.tipo === tipo)];
