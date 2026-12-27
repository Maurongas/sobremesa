/** Decide qué lugares de Overture son cafés de verdad, junta los repetidos y conserva los ids entre una versión y otra.
 *  Aquí no hay red: todo se puede probar con datos inventados. */

export const plano = (s) => (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const metros = (a, b) => { const r = Math.PI / 180, x = (b.lon - a.lon) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371000; };

const CAFE = new Set(['cafe', 'coffee_shop']);
/** Giros donde un nombre con «café» o «coffee» casi siempre sí es un café. */
const CERCA = new Set(['cafeteria', 'bakery', 'dessert_shop', 'breakfast_and_brunch_restaurant', 'tea_room', 'bubble_tea_shop', 'food_and_drink', 'food_truck_stand', 'health_food_restaurant', 'sandwich_shop', 'wine_bar', 'cultural_center', 'candy_store', 'playground', 'restaurant', 'mexican_restaurant', 'grocery_store', 'japanese_restaurant', 'casual_eatery', 'bookstore', undefined]);
const SUENA = /\b(cafe|cafes|cafeteria|caffe|coffee|coffe|coffeeshop|espresso|expresso|barista|kaffee|kahve\w*|latte|cafecito|cafeina|matcha|tostador)\b/;
const NO = /\b(ciber\w*|cyber\w*|internet|laboratorio?s?|clinic\w*|cofepris|instituto|universidad|tecnologico|gasoliner\w*|kfc|papeleria|ferreteria|iglesia|church|jesus christ|gym|estetica|boutique|logistics|pediatra|nutriolog\w*|club de nutricion|grupo aceptacion|plaza milenio|distribuidor|viajes|paleteria|pizza break|chilaquiles|birthday|doll|bulevar costero|wild bean)\b/;

export const esCafe = (p) => {
  const n = plano(p.nombre); if (!n || NO.test(n)) return false;
  return CAFE.has(p.giro) || (CERCA.has(p.giro) && SUENA.test(n));
};

/** De norte a sur; gana la primera que lo contenga. */
export const zona = ({ lat, lon }) =>
  lat > 31.955 ? 'Valle de Guadalupe' : lat < 31.755 ? 'Maneadero' : lon < -116.648 ? 'El Sauzal' :
  lat >= 31.8555 && lat < 31.8795 && lon < -116.6045 ? 'Centro' : lat >= 31.8555 ? 'Norte y este' : lat >= 31.808 ? 'Reforma y playa' : 'Chapultepec y sur';

/** Lo que cambia entre dos fichas del mismo café y no dice nada. */
const VACIAS = /\b(cafe|cafes|coffee|coffe|cafeteria|shop|bar|and|y|the|de|la|el|los|ensenada|ens|roasters|house|company|co|deli|restaurante|bistro)\b/g;
/** Sin orden ni plurales: «Bistró Villa Adelina» y «Villa Adelina Café Bistro» son el mismo. */
const nucleo = (s) => { const p = plano(s), n = p.replace(VACIAS, ' ').trim() || p; return n.split(/\s+/).map((w) => (w.length > 4 ? w.replace(/s$/, '') : w)).sort().join(' '); };
const numero = (c) => plano(c.dir).match(/\b\d{2,5}\b/)?.[0];

export const mismo = (a, b) => {
  if (a.fb && a.fb === b.fb) return true; const d = metros(a, b), x = nucleo(a.nombre), y = nucleo(b.nombre);
  if (x === y) return d < 400 || (d < 3000 && !!numero(a) && numero(a) === numero(b)); if (a.tel && a.tel === b.tel && d < 260) return true;
  return d < 90 && Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x));
};

const RED = /(facebook|instagram|tiktok|twitter|youtube|foursquare|google|goo\.gl|linktr\.ee|surl\.li|x)\.?(com|ee|li|gl)?\//i;
export const leer = (f) => {
  const links = [...(f.websites ?? []), ...(f.socials ?? [])].map((u) => (/^https?:/i.test(u) ? u : `https://${u}`)), uno = (re) => links.map((l) => l.match(re)?.[1]).find(Boolean);
  const dir = f.addresses?.[0]?.freeform?.replace(/\s+/g, ' ').trim();
  return {
    id: f.id, nombre: (f.names?.primary ?? '').replace(/["“”•]/g, '').replace(/(?<=\p{Ll})[ÁÉÍÓÚÑ](?!\p{Ll})/gu, (l) => l.toLowerCase()).replace(/\s+/g, ' ').trim(), giro: f.taxonomy?.primary ?? undefined, lat: +f.lat.toFixed(5), lon: +f.lon.toFixed(5),
    dir: dir && /[a-z]{3}/i.test(dir) && !/https?:/.test(dir) ? dir : undefined, tel: f.phones?.[0], fb: uno(/facebook\.com\/(\d{6,})/), ig: uno(/instagram\.com\/([\w.]{3,30})/i),
    web: links.find((l) => !RED.test(l)), seguro: +(f.confidence ?? 0).toFixed(2), cerrado: ['permanently_closed', 'closed'].includes(f.operating_status) || undefined,
  };
};

/** Junta repetidos: se queda la ficha más confiable y toma de las otras lo que le falte. */
export const juntar = (fichas) => {
  const sale = [];
  for (const f of [...fichas].sort((a, b) => b.seguro - a.seguro)) {
    const ya = sale.find((s) => mismo(s, f)); if (!ya) { sale.push({ ...f }); continue; }
    for (const k of ['dir', 'tel', 'fb', 'ig', 'web']) ya[k] ??= f[k];
  }
  return sale;
};

/** Los registros de la gente apuntan al id: si el café ya estaba, conserva el suyo aunque Overture se lo cambie.
 *  Los que dejan de aparecer no se borran: se marcan, porque puede haber visitas guardadas. */
export const continuar = (antes, ahora, hoy) => {
  const libres = new Set(antes), sale = ahora.map((c) => {
    const ya = [...libres].find((a) => a.id === c.id) ?? [...libres].find((a) => mismo(a, c)); if (ya) libres.delete(ya);
    return { ...c, id: ya?.id ?? c.id, desde: ya?.desde ?? hoy };
  });
  const usados = new Set(sale.map((c) => c.id));
  for (const a of libres) if (!usados.has(a.id)) sale.push({ ...a, fuera: a.fuera ?? hoy });
  return sale;
};

const clave = (s) => plano(s).replace(/ /g, '-');
/** Encima de lo que dicen los mapas va lo que ya se comprobó: los abiertos se enseñan, los cerrados se van, y los que nadie ha confirmado quedan con «duda», escondidos pero a la mano.
 *  Uno que aparece después de esa revisión entra solo, si los mapas están razonablemente seguros. */
export const curar = (cafes, vivos, hoy) => {
  const por = new Map(cafes.map((c) => [c.id, c])), listos = new Set(), fuera = { ...vivos.cerrados, ...vivos.noSon };
  for (const { de, visto = vivos.visto, ...v } of vivos.abiertos) {
    const id = de ?? `v-${clave(v.nombre)}`; let c = por.get(id) ?? (v.lat && !de ? cafes.find((x) => !listos.has(x.id) && !fuera[x.id] && mismo(x, { ...v, dir: undefined })) : undefined);
    if (!c) { c = { id, lat: 0, lon: 0, desde: hoy }; cafes.push(c); por.set(id, c); }
    for (const [k, x] of Object.entries(v)) if (x != null) c[k] = x; if (!v.zona && c.lat) c.zona = undefined; c.visto = visto; delete c.fuera; delete c.duda; listos.add(c.id);
  }
  for (const c of cafes) { if (listos.has(c.id)) continue; if (fuera[c.id]) { c.fuera ??= vivos.visto; c.cerro = true; delete c.duda; continue; } delete c.visto; if (!c.fuera && !(c.desde > vivos.visto && (c.seguro ?? 0) >= 0.5)) c.duda = true; else delete c.duda; }
  return cafes;
};
