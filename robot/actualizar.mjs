/** Rehace public/datos/cafes.json: Overture Maps, la guía local y lo que ya se comprobó (vivos.json). Lo corre GitHub solo, cada día.
 *  No necesita claves. A mano: npm run cafes. Con «-- todo» vuelve a bajar los mapas y las fotos aunque no hayan cambiado. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DuckDBInstance } from '@duckdb/node-api';
import { guia } from './guia.mjs';
import { continuar, curar, esCafe, juntar, leer, zona } from './limpiar.mjs';
import { mirar } from './mirar.mjs';

const SALE = new URL('../public/datos/cafes.json', import.meta.url), CUBO = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com';
/** De La Bufadora y Maneadero hasta el Valle de Guadalupe. */
const CAJA = { o: -116.8, e: -116.5, s: 31.65, n: 32.13 };
const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Tijuana' }), antes = existsSync(SALE) ? JSON.parse(readFileSync(SALE, 'utf8')) : { cafes: [] };

const vivos = JSON.parse(readFileSync(new URL('./vivos.json', import.meta.url), 'utf8')); vivos.abiertos.push(...(await guia(hoy)));
const ojo = JSON.parse(readFileSync(new URL('./ojo.json', import.meta.url), 'utf8'));

const lista = await (await fetch(`${CUBO}/?list-type=2&prefix=release/&delimiter=/`)).text();
const version = [...lista.matchAll(/<Prefix>release\/([\d.-]+)\/<\/Prefix>/g)].map((m) => m[1]).sort().at(-1);
if (!version) throw new Error('Overture no dijo cuál es su versión más nueva');

/** Overture saca versión nueva cada mes: entre una y otra, y salvo los lunes, basta con lo que ya hay. */
const todo = process.argv.includes('todo') || antes.version !== version || new Date(`${hoy}T12:00Z`).getUTCDay() === 1;
const bajar = async () => {
  const db = await (await DuckDBInstance.create(':memory:')).connect();
  await db.run("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';");
  const filas = await db.runAndReadAll(`select to_json(p)::varchar from (
    select id, names, taxonomy, confidence, websites, socials, phones, addresses, operating_status, bbox.xmin::double lon, bbox.ymin::double lat
    from read_parquet('s3://overturemaps-us-west-2/release/${version}/theme=places/type=place/*', hive_partitioning=1)
    where bbox.xmin between ${CAJA.o} and ${CAJA.e} and bbox.ymin between ${CAJA.s} and ${CAJA.n}) p`);
  return filas.getRows().map(([j]) => leer(JSON.parse(j)));
};
let cafes = [...antes.cafes], lugares = [];
if (todo) {
  lugares = await bajar(); const nuevos = juntar(lugares.filter(esCafe)).filter((c) => !ojo.cerrados[c.fb]);
  const vigentes = antes.cafes.filter((c) => !c.fuera && !c.id.startsWith('v-')).length;
  // Si una versión llega rota, más vale quedarse con la de antes que vaciarle la lista a todos.
  if (nuevos.length < 100 || nuevos.length < vigentes * 0.6) throw new Error(`Solo salieron ${nuevos.length} cafés (antes ${vigentes}); no se cambia nada`);
  cafes = continuar(antes.cafes, nuevos, hoy);
}
cafes = curar(cafes, vivos, hoy);

/** ¿Tiene foto? Facebook da la de la página de cada negocio sin clave. Los demás, la que su sitio pone para compartirse. */
const fallas = [], feas = [];
const foto = async (c) => {
  try {
    if (c.fb) { const r = await (await fetch(`https://graph.facebook.com/${c.fb}/picture?redirect=false&width=720&height=720`, { signal: AbortSignal.timeout(15000) })).json(); if (r.data && !r.data.is_silhouette) { const m = ojo.malas[c.fb] ? { cortada: true } : await mirar(Buffer.from(await (await fetch(r.data.url, { signal: AbortSignal.timeout(20000) })).arrayBuffer())); if (!m.vacia && (!m.cortada || ojo.enteras[c.fb])) { c.fondo = m.fondo; c.caja = m.caja; return 'fb'; } feas.push(c.nombre); } if (!r.data) { fallas.push(`${c.nombre}: ${r.error?.message ?? 'sin datos'}`); return c.foto; } }
    if (c.web) {
      const r = await fetch(c.web, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; sobremesa)' } }), h = (await r.text()).slice(0, 400000);
      const m = h.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/i)?.[0].match(/content=["']([^"']+)/i)?.[1]; if (m) { const u = new URL(m.replaceAll('&amp;', '&'), r.url).href; if (u.startsWith('https:')) return u; }
    }
  } catch (e) { fallas.push(`${c.nombre}: ${e.cause?.code ?? e.name} ${e.message}`); Object.assign(c, { fondo: c.eran?.fondo, caja: c.eran?.caja }); return c.foto; }
  return undefined;
};
let i = 0; const viejas = new Map(antes.cafes.map((c) => [c.id, structuredClone(c)])), mirarle = todo ? cafes : cafes.filter((c) => !viejas.has(c.id));
await Promise.all(Array.from({ length: 6 }, async () => { while (i < mirarle.length) { const c = mirarle[i++]; const v = viejas.get(c.id), q = { ...c, foto: v?.foto, fondo: undefined, caja: undefined, eran: v }, f = await foto(q); Object.assign(c, { foto: f, fondo: q.fondo, caja: q.caja }); } }));

// Facebook a veces contesta «sin foto» a todo el mundo: si de golpe se pierden muchas, se conservan las de antes.
const habia = antes.cafes.filter((c) => c.foto === 'fb').length, hay = cafes.filter((c) => c.foto === 'fb').length;
if (hay < habia * 0.7) { console.log(`Facebook solo dio ${hay} fotos de ${habia}; se quedan las de antes`); for (const c of cafes) if (!c.foto) { const v = viejas.get(c.id); Object.assign(c, { foto: v?.foto, fondo: v?.fondo, caja: v?.caja }); } }

for (const c of cafes) { if (c.lat) c.zona ??= zona(c); else c.zona ??= 'Ensenada'; delete c.giro; for (const k of Object.keys(c)) if (c[k] == null) delete c[k]; }
cafes.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.id.localeCompare(b.id));
writeFileSync(SALE, `{"version":"${version}","revisado":"${hoy}","cafes":[\n${cafes.map((c) => JSON.stringify(c)).join(',\n')}\n]}\n`);

const era = new Set(antes.cafes.map((c) => c.id));
console.log(`Overture ${version}${todo ? `, ${lugares.length} lugares` : ' (la misma)'}: ${cafes.filter((c) => !c.fuera && !c.duda).length} cafés abiertos, ${cafes.filter((c) => c.duda).length} sin confirmar, ${cafes.filter((c) => c.foto).length} con foto, ${cafes.filter((c) => !era.has(c.id)).length} nuevos, ${cafes.filter((c) => c.fuera === hoy).length} que ya no aparecen`);
if (feas.length) console.log(`Imagen cortada o vacía, sale el dibujo (${feas.length}): ${feas.join(', ')}`);
if (fallas.length) console.log(`Sin poder ver su foto (${fallas.length}): ${fallas.slice(0, 4).join(' | ')}`);
