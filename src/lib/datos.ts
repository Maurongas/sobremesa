import { Capacitor } from '@capacitor/core';
export interface Cafe { id: string; nombre: string; lat: number; lon: number; zona: string; dir?: string; tel?: string; fb?: string; ig?: string; web?: string; foto?: string; /** Logo con fondo liso: su color y dónde está el dibujo, en porcentajes [x, y, ancho, alto]. */ fondo?: string; caja?: number[]; seguro?: number; desde?: string; fuera?: string; mio?: boolean;
  /** Cuándo se comprobó que está abierto. */ visto?: string; /** Sale en algún mapa, pero nadie ha confirmado que siga ahí: no se enseña, solo se encuentra. */ duda?: boolean; cerro?: boolean; /** Lo encontró el iPhone en los mapas de Apple. */ mapa?: boolean }
export interface Lista { version: string; revisado: string; cafes: Cafe[] }

export const ZONAS = ['Centro', 'Norte y este', 'Reforma y playa', 'Chapultepec y sur', 'El Sauzal', 'Valle de Guadalupe', 'Maneadero'];
export const plano = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
export const metros = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371000; };
export const lejos = (m: number) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 9500 ? 1 : 0)} km`);
/** La misma división que usa el robot. */
export const zonaDe = ({ lat, lon }: { lat: number; lon: number }) => lat > 31.955 ? 'Valle de Guadalupe' : lat < 31.755 ? 'Maneadero' : lon < -116.648 ? 'El Sauzal' : lat >= 31.8555 && lat < 31.8795 && lon < -116.6045 ? 'Centro' : lat >= 31.8555 ? 'Norte y este' : lat >= 31.808 ? 'Reforma y playa' : 'Chapultepec y sur';

/** Dónde va la imagen (cuadrada) de un logo para que se vea entera y del mismo tamaño que las demás en un marco de w × h. Con letrero, deja libre la parte de abajo. */
export const acomodar = ([x, y, a, b]: number[], w: number, h: number, letrero = false) => { const lado = Math.min((w * 80) / a, (h * (letrero ? 70 : 80)) / b, Math.min(w, h) * 1.4); return { lado, x: w / 2 - ((x + a / 2) / 100) * lado, y: h * (letrero ? 0.44 : 0.5) - ((y + b / 2) / 100) * lado }; };
export const imagen = (c: Cafe, px = 360) => (c.foto === 'fb' ? `https://graph.facebook.com/${c.fb}/picture?width=${px}&height=${px}` : c.foto);
const pedir = async (u: string): Promise<Lista> => { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(`lista: ${r.status}`); return r.json(); };
/** La app del iPhone trae una copia adentro y busca la nueva en la página. */
export const traerLista = async (): Promise<Lista> => { if (!Capacitor.isNativePlatform()) return pedir('./datos/cafes.json'); const dentro = await pedir('./datos/cafes.json'); try { const nueva = await pedir('https://maurongas.github.io/sobremesa/datos/cafes.json'); return Array.isArray(nueva.cafes) && nueva.revisado >= dentro.revisado ? nueva : dentro; } catch { return dentro; } };
/** El café de hoy: el mismo para todos y el mismo que enseña el widget (ios/App/Widgets/Datos.swift hace esta cuenta igual). */
export const cafeDeHoy = (cafes: Cafe[], dia = hoy()) => { const l = cafes.filter((c) => !c.fuera && !c.mio && !c.duda && c.foto === 'fb' && (c.seguro ?? 1) >= 0.5).sort((a, b) => (a.id < b.id ? -1 : 1)); return l.length ? l[((Date.parse(`${dia}T00:00:00Z`) / 864e5) * 7919) % l.length] : undefined; };

/** «Nuevo» es lo que llegó después de la primera lista, durante dos meses. */
export const esNuevo = (c: Cafe, primera: string, hoy = Date.now()) => !!c.desde && c.desde > primera && hoy - Date.parse(c.desde) < 60 * 864e5;
export const porConfirmar = (c: Cafe) => !!c.duda;
export const seVe = (c: Cafe) => !c.fuera && !c.duda;
export const hoy = () => new Date().toLocaleDateString('sv-SE');
export const fecha = (iso: string, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => new Date(`${iso}T12:00`).toLocaleDateString('es-MX', o);
/** «@cafe», «instagram.com/cafe» o el link completo que da Instagram al compartir. */
export const sacarIg = (t: string) => { const u = t.trim().match(/instagram\.com\/(?!p\/|reels?\/|explore|stories)@?([\w.]{2,30})/i)?.[1] ?? t.trim().match(/^@([\w.]{2,30})$/)?.[1]; return u?.replace(/\.+$/, '').toLowerCase(); };
/** De «vera_cafe.ens» a «Vera Cafe»: solo para proponer el nombre. */
export const nombreDeIg = (u: string) => u.split(/[._]+/).filter((p) => p && !/^(ens|ensenada|mx|bc|oficial)$/.test(p)).map((p) => p[0].toUpperCase() + p.slice(1)).join(' ');
