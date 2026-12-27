/** Los mapas del iPhone: se les pregunta en el momento qué cafés hay en Ensenada. No piden cuenta ni clave, y lo que encuentran se queda en el teléfono. */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { metros, plano, zonaDe, type Cafe } from './datos';
import { igualdad } from './lista';

export interface Sitio { nombre: string; lat: number; lon: number; dir?: string; tel?: string; web?: string; giro?: string }
const Mapas = registerPlugin<{ cafes: () => Promise<{ sitios: Sitio[] }>; buscar: (o: { texto: string }) => Promise<{ sitios: Sitio[] }> }>('Mapas');
export const hayMapas = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('Mapas');
const conPrisa = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('tardó')), ms))]);
export const buscarAqui = async () => (hayMapas() ? (await conPrisa(Mapas.cafes(), 30000)).sitios : undefined);
export const buscarNombre = async (texto: string) => (hayMapas() ? (await conPrisa(Mapas.buscar({ texto }), 9000)).sitios.filter(cerca) : []);

const cerca = (s: Sitio) => s.lat > 31.65 && s.lat < 32.13 && s.lon > -116.8 && s.lon < -116.5;
const SUENA = /\b(cafe|cafes|cafeteria|caffe|coffee|coffe|espresso|barista|latte|matcha)\b/, NO = /\b(ciber|cyber|internet|instituto|laundry|snacks?|snaks|elotes?|tamales|hamburguesas|helados|tejuino|tarimas)\b/;
const conocido = (s: Sitio, l: Cafe[]) => l.some((c) => { const p = igualdad(s.nombre, c.nombre); if (!c.lat) return p >= 0.8; const d = metros(s, c); return (p >= 0.74 && d < 900) || (p >= 0.45 && d < 45); });
export const comoCafe = (s: Sitio): Cafe => ({ id: `mapa-${plano(s.nombre).replace(/[^a-z0-9]+/g, '-')}-${s.lat.toFixed(4)}`, nombre: s.nombre, lat: s.lat, lon: s.lon, zona: zonaDe(s), dir: s.dir || undefined, tel: s.tel, web: s.web, mapa: true });
/** Solo los que son café y no están ya, aunque estén escondidos o cerrados: esos no deben regresar por la puerta de atrás. */
export const losQueFaltan = (sitios: Sitio[], hay: Cafe[]): Cafe[] => {
  const sale: Cafe[] = []; for (const s of sitios) { const n = plano(s.nombre); if (!cerca(s) || NO.test(n) || !(s.giro === 'cafe' || SUENA.test(n)) || conocido(s, [...hay, ...sale])) continue; sale.push(comoCafe(s)); }
  return sale;
};
