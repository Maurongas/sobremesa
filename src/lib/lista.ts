/** Para quien ya llevaba su lista en Notas: «7. Café tal⭐⭐⭐», «8. Otro❌». Se pega entera y cada renglón busca su café. */
import { metros, plano, type Cafe } from './datos';
import type { Guardado } from './guardado';

export interface Renglon { nombre: string; estrellas?: number; cruz?: boolean }
const ESTRELLA = /⭐|🌟|★|🌠/gu, CRUZ = /❌|✖|✗|✘|❎/u, ADORNO = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}★☆✗✘½]/gu, INICIO = /^\s*(?:\d+\s*[.)\-–]\s*|[-•*–◦]\s+|\[[ x]?\]\s*)/i;

export const leerLista = (t: string): Renglon[] => t.split(/\r?\n/).flatMap((l) => {
  const n = (l.match(ESTRELLA) ?? []).length, cruz = CRUZ.test(l), num = n ? null : l.match(/(\d(?:[.,]\d)?)\s*(?:\/\s*5|estrellas?)\s*$/i), enLista = INICIO.test(l);
  const nombre = l.replace(INICIO, '').replace(ADORNO, '').replace(num?.[0] ?? '\0', '').replace(/[\s:–\-,.=]+$/, '').trim(); if (!/\p{L}|\p{N}/u.test(nombre)) return [];
  const e = n ? Math.min(5, n + (/½/.test(l) ? 0.5 : 0)) : num ? Math.min(5, Number(num[1].replace(',', '.'))) : undefined;
  return e != null ? [{ nombre, estrellas: e }] : cruz ? [{ nombre, cruz }] : enLista ? [{ nombre }] : [];
});

const COMUNES = new Set('cafe caffe coffe coffee cafeteria cafetería the el la los las de del y and e ensenada en shop bar & co'.split(' '));
const partes = (s: string) => plano(s).replace(/['’´`.]/g, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean), propias = (s: string) => { const p = partes(s), q = p.filter((x) => !COMUNES.has(x)); return q.length ? q : p; };
const pares = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const k = s.slice(i, i + 2); m.set(k, (m.get(k) ?? 0) + 1); } return m; };
const parecido = (a: string, b: string) => { if (a === b) return 1; const x = pares(a), y = pares(b); let n = 0, t = 0; for (const [k, v] of x) { n += Math.min(v, y.get(k) ?? 0); t += v; } for (const v of y.values()) t += v; return t ? (2 * n) / t : 0; };

/** Qué tanto se parecen dos nombres, de 0 a 1. Las palabras que lleva medio mundo («café», «la») casi no cuentan. */
export const igualdad = (a: string, b: string) => {
  if (plano(a) === plano(b)) return 1; const p = propias(a), q = propias(b), suelto = p.every((x) => COMUNES.has(x));
  const junto = parecido(p.join(''), q.join('')), todas = p.every((x) => q.some((y) => x === y || (x.length > 4 && parecido(x, y) > 0.75)));
  return Math.min(0.97, Math.max(junto * 0.96, todas && !suelto ? 0.92 - 0.05 * Math.max(0, q.length - p.length) : 0));
};
export const candidatos = (nombre: string, cafes: Cafe[]) => cafes.filter((c) => !c.fuera).map((c) => ({ c, s: igualdad(nombre, c.nombre) })).filter((x) => x.s > 0.5).sort((a, b) => b.s - a.s || Number(!!a.c.duda) - Number(!!b.c.duda) || (b.c.seguro ?? 1) - (a.c.seguro ?? 1)).slice(0, 5);
export const PARECE = 0.74;

/** Si un café que alguien agregó a mano aparece después en la lista, sus visitas se pasan al de la lista. */
export const adoptar = (g: Guardado, cafes: Cafe[]): Partial<Guardado> => {
  const pasa = new Map([...g.mios, ...(g.hallados ?? [])].flatMap((m) => { const iguales = cafes.filter((c) => !c.fuera && plano(c.nombre) === plano(m.nombre)), c = m.lat ? iguales.find((c) => metros(c, m) < 300) : iguales.length === 1 ? iguales[0] : undefined; return c ? [[m.id, c.id] as const] : []; })); if (!pasa.size) return {};
  const a = (id: string) => pasa.get(id) ?? id; return { mios: g.mios.filter((m) => !pasa.has(m.id)), hallados: (g.hallados ?? []).filter((m) => !pasa.has(m.id)), visitas: g.visitas.map((v) => ({ ...v, cafe: a(v.cafe) })), quiero: [...new Set(g.quiero.map(a))] };
};
