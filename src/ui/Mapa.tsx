import 'maplibre-gl/dist/maplibre-gl.css';
import { Map as M, setWorkerUrl, type GeoJSONSource, type StyleSpecification } from 'maplibre-gl';
import obrero from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useEffect, useRef, useState } from 'react';
import type { Cafe } from '../lib/datos';
import { COLOR, estrella, olas } from '../lib/figuras';
import { useApp } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { estrellas } from '../lib/rubrica';
import { useVivos } from './Cafes';
import { Foto } from './Foto';
import { Estrellas } from './Papel';

setWorkerUrl(obrero);
/** Papel blanco, calles a lápiz y mar de plumón. */
const pintar = (s: StyleSpecification): StyleSpecification => ({ ...s, layers: s.layers.filter((l) => !/shield|building|aeroway|landuse_res|glacier|ice_shelf|tunnel|railway|boundary/.test(l.id)).map((l) => {
  const p = (paint: object, layout = {}) => ({ ...l, paint: { ...('paint' in l ? l.paint : {}), ...paint }, layout: { ...('layout' in l ? l.layout : {}), ...layout } }) as typeof l;
  if (l.type === 'background') return p({ 'background-color': '#ffffff' }); if (l.id === 'water') return { ...l, paint: { 'fill-pattern': 'mar' } } as typeof l; if (l.type === 'fill') return p({ 'fill-color': '#edf3ee', 'fill-opacity': 0.8 });
  if (l.type === 'line') return p({ 'line-color': /waterway/.test(l.id) ? '#8fb0ff' : /casing/.test(l.id) ? '#ffffff' : /motorway|major/.test(l.id) ? '#b9b9be' : '#dedee2' }); if (l.type === 'symbol') return p({ 'text-color': /water/.test(l.id) ? '#ffffff' : '#0b0b0c', 'text-halo-color': /water/.test(l.id) ? COLOR.azul : '#ffffff', 'text-halo-width': 1.4 }, 'layout' in l && l.layout && 'text-field' in l.layout ? { 'text-field': ['coalesce', ['get', 'name:es'], ['get', 'name']] } : {}); return l;
}) });
const trozo = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; f(x); return x.getImageData(0, 0, w, h); };

export default function Mapa() {
  const caja = useRef<HTMLDivElement>(null), mapa = useRef<M | null>(null), { vivos, resumen } = useVivos(), quiero = useApp((e) => e.quiero), ubicar = useApp((e) => e.ubicar), { abrir, avisar } = useIr(), [listo, ponListo] = useState(false), [falla, ponFalla] = useState(false), [cual, elegir] = useState<Cafe>(), datos = useRef(vivos); datos.current = vivos;
  useEffect(() => {
    let vivo = true, hecho: M | undefined; void (async () => {
      try {
        const estilo = pintar(await (await fetch('https://tiles.openfreemap.org/styles/positron')).json()), i = new Image(); i.src = './carton.webp'; await i.decode(); if (!vivo) return;
        const m = (hecho = new M({ container: caja.current!, style: estilo, center: [-116.612, 31.858], zoom: 12.4, minZoom: 8.5, maxZoom: 18, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false })); mapa.current = m; m.touchZoomRotate.disableRotation();
        m.on('styleimagemissing', (e) => { if (e.id === 'mar') m.addImage('mar', trozo(192, 96, (x) => { x.fillStyle = COLOR.azul; x.fillRect(0, 0, 192, 96); x.strokeStyle = '#ffffff55'; x.lineWidth = 4; x.lineCap = 'round'; for (const y of [26, 74]) { x.beginPath(); for (let a = -48; a < 240; a += 48) { x.moveTo(a + (y > 50 ? 24 : 0), y); x.quadraticCurveTo(a + 12 + (y > 50 ? 24 : 0), y - 14, a + 24 + (y > 50 ? 24 : 0), y); x.quadraticCurveTo(a + 36 + (y > 50 ? 24 : 0), y + 14, a + 48 + (y > 50 ? 24 : 0), y); } x.stroke(); } }), { pixelRatio: 2 }); });
        m.on('load', () => {
          if (!vivo) return; m.addImage('estrella', trozo(120, 120, (x) => { x.translate(60, 60); x.scale(0.54, 0.54); x.shadowColor = '#0007'; x.shadowBlur = 8; x.shadowOffsetY = 4; x.fillStyle = x.createPattern(i, 'repeat')!; const p = new Path2D(estrella(4)); x.fill(p); x.shadowColor = 'transparent'; x.strokeStyle = '#0b0b0c'; x.lineWidth = 7; x.lineJoin = 'round'; x.stroke(p); }), { pixelRatio: 2.6 });
          m.addSource('cafes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'por', type: 'circle', source: 'cafes', filter: ['!', ['get', 'fui']], paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 13, 5, 16, 9], 'circle-color': ['case', ['get', 'quiero'], COLOR.azul, '#0b0b0c'], 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' } });
          m.addLayer({ id: 'fui', type: 'symbol', source: 'cafes', filter: ['get', 'fui'], layout: { 'icon-image': 'estrella', 'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 13, 0.85, 16, 1.25], 'icon-allow-overlap': true } });
          m.addLayer({ id: 'nombres', type: 'symbol', source: 'cafes', minzoom: 14.6, layout: { 'text-field': ['get', 'nombre'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top', 'text-max-width': 9 }, paint: { 'text-color': '#0b0b0c', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 } });
          m.on('click', (e) => { const r = 18, f = m.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: ['por', 'fui'] }).map((f) => { const c = datos.current.find((c) => c.id === f.properties.id)!, p = m.project([c.lon, c.lat]); return { c, d: Math.hypot(p.x - e.point.x, p.y - e.point.y) }; }).sort((a, b) => a.d - b.d)[0]; elegir(f?.c); if (f) m.easeTo({ center: [f.c.lon, f.c.lat], duration: 350 }); });
          ponListo(true);
        });
      } catch { if (vivo) ponFalla(true); }
    })(); return () => { vivo = false; hecho?.remove(); mapa.current = null; };
  }, []);
  useEffect(() => { if (!listo) return; (mapa.current?.getSource('cafes') as GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: vivos.filter((c) => c.lat).map((c) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [c.lon, c.lat] }, properties: { id: c.id, nombre: c.nombre, fui: resumen.has(c.id), quiero: quiero.includes(c.id) } })) }); }, [listo, vivos, resumen, quiero]);
  const aqui = async () => { if (!(await ubicar())) return avisar('Para verte en el mapa, permite la ubicación en Ajustes de tu iPhone.'); const p = useApp.getState().aqui!, m = mapa.current; if (!m) return; const s = m.getSource('yo') as GeoJSONSource | undefined, d = { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] }, properties: {} }; if (s) s.setData(d); else { m.addSource('yo', { type: 'geojson', data: d }); m.addLayer({ id: 'yo', type: 'circle', source: 'yo', paint: { 'circle-radius': 9, 'circle-color': COLOR.rojo, 'circle-stroke-width': 3, 'circle-stroke-color': '#fff' } }); } m.easeTo({ center: [p.lon, p.lat], zoom: Math.max(14, m.getZoom()) }); };
  const r = cual && resumen.get(cual.id);
  return <div className="pantalla mapa"><div ref={caja} className="tablero" role="application" aria-label="Mapa de cafés de Ensenada" />{!listo && <p className="cargando">{falla ? 'El mapa necesita internet.' : 'Dibujando el mapa…'}</p>}
    <button className="boton cerca" onClick={() => void aqui()}>Dónde estoy</button>
    {cual && <button className="tarjeta" key={cual.id} data-cafe={cual.id} onClick={() => abrir({ t: 'cafe', id: cual.id })}><Foto cafe={cual} px={160} color={!!r} prisa /><span><strong>{cual.nombre}</strong>{r ? <span className="fila"><Estrellas valor={estrellas(r.total)} talla={18} semilla={3} /><b>{estrellas(r.total).toFixed(1)}</b></span> : <small>{cual.dir ?? cual.zona}</small>}</span></button>}</div>;
}
