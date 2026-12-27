/** ensenadacafes.com es la guía local: cada día se le pregunta su índice (una sola consulta) y solo se abren las páginas que no estaban, despacio, como pide su robots.txt. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const DONDE = new URL('./guia.json', import.meta.url), INDICE = 'https://ensenadacafes.com/listing-sitemap.xml', YO = { headers: { 'user-agent': 'Mozilla/5.0 (compatible; sobremesa)' } };

export const leerPagina = (t) => {
  const n = t.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;|&#8217;|&rsquo;/g, '’').replace(/\s+/g, ' ').trim(), num = (k) => Number(t.match(new RegExp(`data-${k}="([-\\d.]+)"`))?.[1]);
  const lat = num('latitude'), lon = num('longitude'); if (!n || !(lat > 31.6 && lat < 32.2)) return;
  return { nombre: n, lat: +lat.toFixed(5), lon: +lon.toFixed(5), dir: t.match(/data-address="([^"]+)"/)?.[1].split(/,\s*\d{5}/)[0].trim() || undefined, ig: t.match(/instagram\.com\/(?!p\/|reel)([\w.]{3,30})/)?.[1] };
};
/** Los cafés que la guía subió desde la última vez. Si no contesta, no pasa nada: se intenta mañana. */
export const guia = async (hoy) => {
  const g = existsSync(DONDE) ? JSON.parse(readFileSync(DONDE, 'utf8')) : { vistas: [], nuevos: [] };
  try {
    const r = await fetch(INDICE, { ...YO, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`contestó ${r.status}`);
    const faltan = [...(await r.text()).matchAll(/<loc>(https:\/\/ensenadacafes\.com\/cafe\/([^/<]+)\/)<\/loc>/g)].filter((m) => !g.vistas.includes(m[2])).slice(0, 12);
    for (const [, u, clave] of faltan) { await new Promise((ok) => setTimeout(ok, 10000)); const p = await fetch(u, { ...YO, signal: AbortSignal.timeout(20000) }); if (!p.ok) continue; const c = leerPagina(await p.text()); g.vistas.push(clave); if (c) g.nuevos.push({ ...c, visto: hoy }); }
    if (faltan.length) writeFileSync(DONDE, `${JSON.stringify(g, null, 0)}\n`); console.log(`Guía local: ${faltan.length} páginas nuevas`);
  } catch (e) { console.log(`La guía local no contestó (${e.message}); mañana se intenta otra vez`); }
  return g.nuevos;
};
