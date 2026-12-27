/** El perfil viaja completo dentro del link, después del #: no hay servidor ni cuenta, y lo que va ahí nunca se manda a nadie más.
 *  No lleva notas ni fechas: a qué cafés, cuánto, sus estampas y, si la persona quiere, su foto en chiquito. */
import type { Cafe } from './datos';
import { AVES, type Ave } from './aves';
import { COLOR } from './figuras';
import { CRITERIOS, resumir, type Clave, type Estampa, type Visita } from './rubrica';
import { esTrazo } from './trazo';

export interface Tapa { color: string; figura: string }
export interface Fila { id: string; total: number; veces: number; notas: Partial<Record<Clave, number>>; nombre?: string; zona?: string; estampas?: string[] }
/** Lo que hace que un perfil sea de alguien. */
export interface Persona { frase?: string; ave?: Ave; /** JPEG en base64, de unos 2 KB. */ cara?: string; estampas?: Estampa[] }
export interface Compartido extends Persona { nombre: string; tapa: Tapa; dia: string; filas: Fila[]; quiero: string[] }

const b64 = (b: Uint8Array) => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const de64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const pasar = async (b: Uint8Array, por: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(por as ReadableWritablePair<Uint8Array, Uint8Array>)).arrayBuffer());

/** Los ids de Overture son largos; con ocho letras no se repite ninguno en la ciudad. Los nuestros (v-…) van completos. */
export const corto = (id: string) => (/^[\da-f-]{30,}$/i.test(id) ? id.replace(/-/g, '').slice(0, 8) : id);

export const armar = (nombre: string, tapa: Tapa, visitas: Visita[], quiero: string[], cafes: Map<string, Cafe>, dia: string, yo: Persona = {}): Compartido => {
  const por = visitas.reduce((m, v) => m.set(v.cafe, [...(m.get(v.cafe) ?? []), v]), new Map<string, Visita[]>());
  const usadas = new Set(visitas.flatMap((v) => v.estampas ?? []));
  return { nombre, tapa, dia, quiero, ...yo, estampas: (yo.estampas ?? []).filter((e) => usadas.has(e.id)), filas: [...por].map(([id, vs]) => { const r = resumir(vs)!, c = cafes.get(id); return { id, total: r.total, veces: r.veces, notas: r.notas, ...(r.estampas.length && { estampas: r.estampas }), ...((c?.mio || c?.mapa) && { nombre: c.nombre, zona: c.zona }) }; }).sort((a, b) => b.total - a.total) };
};

export const cifrar = async (p: Compartido) => {
  const filas = p.filas.map((f) => [f.nombre ? `~${f.nombre}` : corto(f.id), f.total, f.veces, CRITERIOS.map((c) => (f.notas[c.clave] == null ? 0 : Math.round(f.notas[c.clave]! * 10))), ...(f.zona ? [f.zona] : [])]);
  const est = p.estampas ?? [], quien = [p.frase ?? '', p.ave ?? '', p.cara ?? '', est.map((e) => [e.signo ?? '', e.trazo ?? '', e.texto, e.color]), p.filas.map((f) => (f.estampas ?? []).map((x) => est.findIndex((e) => e.id === x)).filter((i) => i >= 0))];
  return b64(await pasar(new TextEncoder().encode(JSON.stringify([1, p.nombre, p.tapa.color, p.tapa.figura, p.dia, filas, p.quiero.map(corto), quien])), new CompressionStream('deflate-raw')));
};

const texto = (x: unknown, n: number) => String(x ?? '').slice(0, n);
export const descifrar = async (codigo: string, cafes: Iterable<Cafe>): Promise<Compartido> => {
  const crudo = JSON.parse(new TextDecoder().decode(await pasar(de64(codigo), new DecompressionStream('deflate-raw')))); if (!Array.isArray(crudo) || crudo[0] !== 1 || !Array.isArray(crudo[5])) throw new Error('No es un perfil de Sobremesa');
  const largo = new Map([...cafes].map((c) => [corto(c.id), c.id])), num = (x: unknown, max: number) => Math.min(max, Math.max(0, Number(x) || 0)), lista = (x: unknown) => (Array.isArray(x) ? x : []) as unknown[];
  const q = lista(crudo[7]), estampas: Estampa[] = lista(q[3]).slice(0, 60).map((e, i) => { const [s, t, d, c] = lista(e); return { id: `e${i}`, texto: texto(d, 40), color: COLOR[texto(c, 12)] ? texto(c, 12) : 'azul', ...(esTrazo(t) ? { trazo: t } : s ? { signo: [...texto(s, 16)].slice(0, 8).join('') } : {}) }; }), cuales = lista(q[4]);
  return {
    frase: texto(q[0], 60) || undefined, ave: AVES.find((a) => a === q[1]), cara: typeof q[2] === 'string' && q[2].length < 24000 && /^[\w+/]+=*$/.test(q[2]) ? q[2] : undefined, estampas,
    nombre: texto(crudo[1], 40), tapa: { color: texto(crudo[2], 12), figura: texto(crudo[3], 12) }, dia: /^\d{4}-\d\d-\d\d$/.test(crudo[4]) ? crudo[4] : '',
    filas: (crudo[5] as unknown[][]).slice(0, 2000).map((f, k) => { const suyas = lista(cuales[k]).flatMap((i) => estampas[Number(i)]?.id ?? []), propio = texto(f[0], 90).startsWith('~'); return { id: propio ? texto(f[0], 90) : largo.get(texto(f[0], 90)) ?? texto(f[0], 90), total: num(f[1], 110), veces: num(f[2], 999), notas: Object.fromEntries(CRITERIOS.flatMap((c, i) => { const n = num((f[3] as unknown[])?.[i], 50); return n ? [[c.clave, n / 10]] : []; })), ...(propio && { nombre: texto(f[0], 90).slice(1), zona: texto(f[4], 40) }), ...(suyas.length && { estampas: suyas }) }; }),
    quiero: (Array.isArray(crudo[6]) ? crudo[6] : []).slice(0, 2000).map((q: unknown) => largo.get(texto(q, 90)) ?? texto(q, 90)),
  };
};
/** Acepta el link entero, el pedazo de después del # o un mensaje de WhatsApp con el link en medio. */
export const sacarCodigo = (s: string) => s.match(/#v=([\w-]+)/)?.[1] ?? (/^[\w-]{30,}$/.test(s.trim()) ? s.trim() : undefined);
