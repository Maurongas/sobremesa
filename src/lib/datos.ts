import { Capacitor } from '@capacitor/core';
export interface Cafe { id: string; nombre: string; lat: number; lon: number; zona: string; dir?: string; tel?: string; fb?: string; ig?: string; web?: string; foto?: string; seguro?: number; desde?: string; fuera?: string; mio?: boolean }
export interface Lista { version: string; revisado: string; cafes: Cafe[] }

export const ZONAS = ['Centro', 'Norte y este', 'Reforma y playa', 'Chapultepec y sur', 'El Sauzal', 'Valle de Guadalupe', 'Maneadero'];
export const plano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
export const metros = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371000; };
export const lejos = (m: number) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 9500 ? 1 : 0)} km`);
/** La misma división que usa el robot. */
export const zonaDe = ({ lat, lon }: { lat: number; lon: number }) => lat > 31.955 ? 'Valle de Guadalupe' : lat < 31.755 ? 'Maneadero' : lon < -116.648 ? 'El Sauzal' : lat >= 31.8555 && lat < 31.8795 && lon < -116.6045 ? 'Centro' : lat >= 31.8555 ? 'Norte y este' : lat >= 31.808 ? 'Reforma y playa' : 'Chapultepec y sur';

export const imagen = (c: Cafe, px = 360) => (c.foto === 'fb' ? `https://graph.facebook.com/${c.fb}/picture?width=${px}&height=${px}` : c.foto);
const pedir = async (u: string): Promise<Lista> => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(`lista: ${r.status}`); return r.json(); };
/** La app del iPhone trae una copia adentro y busca la nueva en la página. */
export const traerLista = async (): Promise<Lista> => { if (!Capacitor.isNativePlatform()) return pedir('./datos/cafes.json'); const dentro = await pedir('./datos/cafes.json'); try { const nueva = await pedir('https://maurongas.github.io/sobremesa/datos/cafes.json'); return Array.isArray(nueva.cafes) && nueva.revisado >= dentro.revisado ? nueva : dentro; } catch { return dentro; } };
/** El café de hoy: el mismo para todos y el mismo que enseña el widget (ios/App/Widgets/Datos.swift hace esta cuenta igual). */
export const cafeDeHoy = (cafes: Cafe[], dia = hoy()) => { const l = cafes.filter((c) => !c.fuera && !c.mio && c.foto === 'fb' && (c.seguro ?? 1) >= 0.5).sort((a, b) => (a.id < b.id ? -1 : 1)); return l.length ? l[((Date.parse(`${dia}T00:00:00Z`) / 864e5) * 7919) % l.length] : undefined; };

/** «Nuevo» es lo que llegó después de la primera lista, durante dos meses. */
export const esNuevo = (c: Cafe, primera: string, hoy = Date.now()) => !!c.desde && c.desde > primera && hoy - Date.parse(c.desde) < 60 * 864e5;
export const porConfirmar = (c: Cafe) => !c.mio && (c.seguro ?? 1) < 0.35;
export const hoy = () => new Date().toLocaleDateString('sv-SE');
export const fecha = (iso: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => new Date(`${iso}T12:00`).toLocaleDateString('es-MX', o);
