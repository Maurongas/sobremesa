/** Historias y publicaciones: se dibujan en el teléfono y salen por el menú de compartir, donde está Instagram. */
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { fecha, hoy, acomodar, imagen, type Cafe } from './datos';
import { armar, cifrar, type Compartido } from './enlace';
import { cartonPath, COLOR, estrella, olas, rayones, semilla, trazos, type Figura } from './figuras';
import { leerFoto, todosPuntos, useApp } from './guardado';
import { CRITERIOS, decir, estrellas, totalDe, type Visita } from './rubrica';
import { renglones } from '../ui/Papel';
import { FIGURA, PEGUES } from '../ui/Calificar';

const W = 1080, LETRA = '"League Gothic"', SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif', MANO = '"Covered By Your Grace"', TINTA = '#0b0b0c';
export type Formato = 'historia' | 'publicacion';
export const ALTO: Record<Formato, number> = { historia: 1920, publicacion: 1350 };
/** Instagram tapa la parte de arriba y la de abajo de una historia: ahí solo va decoración. */
const aire = (f: Formato) => (f === 'historia' ? { a: 240, b: 1920 - 330 } : { a: 64, b: 1350 - 64 });
type C = CanvasRenderingContext2D;
type Papel = CanvasPattern | string;
const traer = (src: string, cors = true) => new Promise<HTMLImageElement | undefined>((ok) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(undefined); i.src = src; });
const lienzo = async (f: Formato, fondo = '#fff') => { const c = document.createElement('canvas'), H = ALTO[f]; c.width = W; c.height = H; const x = c.getContext('2d')!; await Promise.all([document.fonts.load(`100px ${LETRA}`, 'Ññ'), document.fonts.load(`40px ${MANO}`, 'Ññ')]); const k = await traer('./carton.webp', false), carton: Papel = k ? x.createPattern(k, 'repeat')! : '#c19a6b'; x.fillStyle = fondo === 'carton' ? carton : fondo; x.fillRect(0, 0, W, H); return { c, x, carton, H, ...aire(f) }; };
const tam = (x: C, t: string, ancho: number, max: number) => { x.font = `100px ${LETRA}`; return Math.min(max, (ancho / x.measureText(t.toUpperCase()).width) * 100); };
/** Un renglón que llena el ancho. Regresa dónde termina. */
const renglon = (x: C, t: string, y: number, color: string, ancho = W - 120, max = 300) => { const s = tam(x, t, ancho, max); x.font = `${s}px ${LETRA}`; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText('H').actualBoundingBoxAscent, acento = /[ÁÉÍÓÚÑÜ]/.test(t.toUpperCase()) ? s * 0.16 : 0; x.fillText(t.toUpperCase(), W / 2, y + acento + m); return y + acento + m + s * 0.1; };
const nombreEn = (x: C, n: string, y: number, color: string, f: Formato) => { const l = renglones(n), max = [0, 300, 230, 170][l.length] * (f === 'historia' ? 1 : 0.72); for (const t of l) y = renglon(x, t, y, color, W - 120, max) + 10; return y; };
const subtitulo = (x: C, t: string, cx: number, cy: number, s = 44, fondo = TINTA, letra = '#fff') => { x.font = `600 ${s}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width + s * 0.9; x.fillStyle = fondo; x.fillRect(cx - w / 2, cy - s * 0.75, w, s * 1.5); x.fillStyle = letra; x.fillText(t, cx, cy + s * 0.04); };
const estrellasEn = (x: C, valor: number, cx: number, cy: number, r: number, carton: Papel, s: number, extra = false, lapiz = '#0b0b0c77', orilla = '#7a5630') => {
  const paso = r * 2.12, x0 = cx - (paso * (extra ? 4.75 : 4)) / 2;
  for (let i = 0; i < 5; i++) { const p = new Path2D(estrella(s + i)), llena = Math.max(0, Math.min(1, valor - i)); x.save(); x.translate(x0 + paso * i, cy); x.rotate(((((s * (i + 3)) % 17) - 8) * Math.PI) / 180); x.scale(r / 100, r / 100); x.lineJoin = 'round'; x.strokeStyle = lapiz; x.lineWidth = 6; x.setLineDash([16, 13]); x.stroke(p); if (llena > 0.04) { x.setLineDash([]); x.beginPath(); x.rect(-112, -112, 12 + llena * 200 + (llena > 0.96 ? 12 : 0), 224); x.clip(); x.shadowColor = '#0007'; x.shadowBlur = 12; x.shadowOffsetY = 6; x.fillStyle = carton; x.fill(p); x.shadowColor = 'transparent'; x.strokeStyle = orilla; x.lineWidth = 6.5; x.stroke(p); } x.restore(); }
  if (extra) { x.save(); x.translate(x0 + paso * 4.86, cy - r * 0.2); x.rotate(0.28); x.scale(r / 170, r / 170); x.fillStyle = COLOR.azul; x.fill(new Path2D(estrella(s + 9))); x.restore(); }
};
const figuraEn = (x: C, f: Figura, cx: number, cy: number, t: number, carton: Papel, color: string, nivel = 1) => {
  const d = new Path2D(cartonPath[f]), z = new Path2D(trazos[f]); x.save(); x.translate(cx - t / 2, cy - t / 2); x.scale(t / 300, t / 300); x.lineJoin = 'bevel'; x.save(); x.shadowColor = '#0005'; x.shadowBlur = 14; x.shadowOffsetY = 6; x.fillStyle = carton; x.strokeStyle = carton; x.lineWidth = 40; x.stroke(d); x.shadowColor = 'transparent'; x.fill(d); x.lineWidth = 34; if (f !== 'estrella') x.stroke(z); x.restore();
  x.save(); x.clip(d); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = color; x.lineWidth = 13.5; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', rayones[f][0]); x.setLineDash([p.getTotalLength() * nivel, 1e5]); x.stroke(new Path2D(rayones[f][0])); x.restore();
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#0b0b0c'; x.lineWidth = 6.5; x.stroke(d); x.stroke(z); x.restore();
};
const olasEn = (x: C, y: number, color: string, k = 0, sx = 2.75, sy = 2.2) => { x.save(); x.strokeStyle = color; x.lineCap = 'round'; x.translate(-10, y); x.scale(sx, sy); x.lineWidth = 4.2; for (const d of olas[k % 3]) x.stroke(new Path2D(d)); x.restore(); };
/** El mar de plumón que llena lo que Instagram tapa abajo. */
const mar = (x: C, y: number, H: number, color: string) => { x.fillStyle = color; x.beginPath(); x.moveTo(0, y); for (let a = 0; a <= W; a += 90) x.quadraticCurveTo(a + 22, y - 30, a + 45, y - 4), x.quadraticCurveTo(a + 68, y + 16, a + 90, y); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill(); for (let k = 0, b = y + 26; b < H; b += 92, k++) olasEn(x, b, '#ffffff66', k); };
const llenar = (x: C, i: CanvasImageSource & { width: number; height: number }, a: number, b: number, w: number, h: number) => { const k = Math.max(w / i.width, h / i.height), sw = w / k, sh = h / k; x.drawImage(i, (i.width - sw) / 2, (i.height - sh) / 2, sw, sh, a, b, w, h); };
type Cara = { i?: HTMLImageElement; logo?: boolean };
const cara = async (c: Cafe, visita?: string): Promise<Cara> => { const b = visita ? await leerFoto(visita) : undefined; if (b) { const u = URL.createObjectURL(b), i = await traer(u, false); URL.revokeObjectURL(u); if (i) return { i }; } const s = imagen(c, 720), i = s ? await traer(s) : undefined; return { i, logo: !!i && !!c.fondo && !!c.caja }; };
/** Qué tan ancho va el marco: una foto manda con su propia forma, y un logo o un dibujo se acomodan en lo que haya. */
const forma = ({ i, logo }: Cara, libre: number) => (i && !logo ? Math.max(0.72, Math.min(libre, i.width / i.height)) : libre);
const caraEn = (x: C, { i, logo }: Cara, c: Cafe, a: number, b: number, w: number, h: number, carton: Papel, letrero = false) => {
  if (!i) { const s = semilla(c.id); figuraEn(x, (['taza', 'pez', 'sol', 'casa'] as const)[s % 4], a + w / 2, b + h / 2, Math.min(w, h) * 0.86, carton, COLOR.azul, 0.8); return; }
  if (logo) { const l = acomodar(c.caja!, w, h, letrero); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = c.fondo!; x.fillRect(a, b, w, h); const o = i.width * 0.018, d = l.lado * 0.018; x.drawImage(i, o, o, i.width - o * 2, i.height - o * 2, a + l.x + d, b + l.y + d, l.lado - d * 2, l.lado - d * 2); x.restore(); return; }
  const r = i.width / i.height, m = w / h; if (Math.min(r / m, m / r) > 0.72) return llenar(x, i, a, b, w, h);
  // No cabe sin cortarla de más: va completa y a los lados sigue ella misma, borrosa. Safari no tiene ctx.filter, así que se borra encogiéndola.
  let t: HTMLCanvasElement | HTMLImageElement = i; for (const n of [18, 60]) { const k = document.createElement('canvas'); k.width = n; k.height = Math.max(4, Math.round(n / m)); const q = k.getContext('2d')!; q.imageSmoothingQuality = 'high'; llenar(q, t, 0, 0, k.width, k.height); t = k; }
  x.save(); x.imageSmoothingQuality = 'high'; x.drawImage(t, a, b, w, h); x.fillStyle = '#06060766'; x.fillRect(a, b, w, h); const e = Math.min(w / i.width, h / i.height); x.drawImage(i, a + (w - i.width * e) / 2, b + (h - i.height * e) / 2, i.width * e, i.height * e); x.restore();
};

const tiraEn = (x: C, t: string, a: number, b: number, g: number, fondo: Papel, letra: string, s = 46) => { x.save(); x.font = `${s}px ${MANO}`; x.textAlign = 'left'; x.textBaseline = 'middle'; const w = x.measureText(t).width + s * 1.1; x.translate(Math.min(a, W - w - 30) + w / 2, b); x.rotate((g * Math.PI) / 180); x.shadowColor = '#0006'; x.shadowBlur = 10; x.shadowOffsetY = 4; x.fillStyle = fondo; x.fillRect(-w / 2, -s * 0.8, w, s * 1.6); x.shadowColor = 'transparent'; x.fillStyle = letra; x.fillText(t, -w / 2 + s * 0.55, s * 0.06); x.restore(); };
const tirasEn = (x: C, v: Visita, a: number, b: number, w: number, h: number, carton: Papel) => { const e = useApp.getState(), l = [...v.mas.map((id) => [todosPuntos(e, 'mas'), id] as const), ...v.menos.map((id) => [todosPuntos(e, 'menos'), id] as const)]; l.slice(0, 6).forEach(([de, id], i) => { const t = de.find((p) => p.id === id)?.texto, [px, py, g] = PEGUES[i], no = v.menos.includes(id); if (t) tiraEn(x, t, a + (w * px) / 100, b + (h * py) / 100 + 40, g, no ? COLOR.rojo : carton, no ? '#fff' : TINTA); }); };
const pie = (c: Cafe, v: Visita) => [c.zona, v.fecha && fecha(v.fecha, { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(', ');

export type Estilo = 'cartel' | 'pelicula' | 'collage' | 'lista' | 'fotos';
export const ESTILOS: Record<Estilo, string> = { cartel: 'Cartel', pelicula: 'Película', collage: 'Recortes', lista: 'Lista', fotos: 'Fotos' };

/** Una visita en tres looks: cartel blanco, cuadro de película o collage de cartón. */
export const dibujarVisita = async (estilo: Estilo, v: Visita, c: Cafe, f: Formato) => {
  const t = totalDe(v), e = estrellas(t), foto = v.foto ? v.id : undefined, s = v.creada % 50, largo = f === 'historia', q = await cara(c, foto);
  if (estilo === 'pelicula') {
    const { c: hoja, x, carton, a, b } = await lienzo(f, '#060607'); const y = nombreEn(x, c.nombre, a, '#fff', f) + 34, h = b - y - (largo ? 300 : 240); caraEn(x, q, c, 0, y, W, h, carton, true);
    const g = x.createLinearGradient(0, y + h - 260, 0, y + h); g.addColorStop(0, '#06060700'); g.addColorStop(1, '#060607cc'); x.fillStyle = g; x.fillRect(0, y + h - 260, W, 260); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 600 58px ${SANS}`; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = TINTA; x.strokeText(decir(t), W / 2, y + h - 74); x.fillStyle = '#fff'; x.fillText(decir(t), W / 2, y + h - 74);
    estrellasEn(x, e, W / 2, y + h + (largo ? 130 : 112), largo ? 78 : 66, carton, s, t > 100, '#ffffff88', '#e0bd8c'); x.font = `600 32px ${SANS}`; x.fillStyle = '#b9b9be'; x.fillText(pie(c, v), W / 2, y + h + (largo ? 256 : 214)); return hoja;
  }
  if (estilo === 'collage') {
    const { c: hoja, x, carton, a, b } = await lienzo(f, 'carton'); const l = renglones(c.nombre), st = largo ? 190 : 132; let y = a; l.forEach((r, i) => { const z = tam(x, r, W - 260, l.length > 2 ? st * 0.72 : st), g = (i % 2 ? 1.3 : -1.6) * (Math.PI / 180); x.font = `${z}px ${LETRA}`; const w = x.measureText(r.toUpperCase()).width + 70, h = z * 1.12; x.save(); x.translate(W / 2 + (i % 2 ? 26 : -18), y + h / 2); x.rotate(g); x.shadowColor = '#0007'; x.shadowBlur = 16; x.shadowOffsetY = 7; x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent'; x.fillStyle = COLOR.rojo; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.toUpperCase(), 0, z * 0.05); x.restore(); y += h * 0.94; });
    const abajo = largo ? 400 : 330, h = b - y - abajo - 30, w = Math.min(W - 150, h * forma(q, 1.12)); x.save(); x.translate(W / 2, y + 26 + h / 2); x.rotate(-0.032); x.shadowColor = '#0008'; x.shadowBlur = 26; x.shadowOffsetY = 12; x.fillStyle = '#fff'; x.fillRect(-w / 2 - 24, -h / 2 - 24, w + 48, h + 48); x.shadowColor = 'transparent'; caraEn(x, q, c, -w / 2, -h / 2, w, h, carton, true); x.restore(); tirasEn(x, v, (W - w) / 2 - 20, y + 26, w, h, '#ffe071'); subtitulo(x, decir(t), W / 2, y + h + 22, 48);
    y += h + (largo ? 160 : 138); estrellasEn(x, e, W / 2, y, largo ? 80 : 66, '#fff', s, t > 100, '#0b0b0c99', TINTA); const ps = CRITERIOS.filter((k) => v.notas[k.clave]), ta = largo ? 190 : 158; ps.forEach((k, i) => figuraEn(x, FIGURA[k.clave], W / 2 + (i - (ps.length - 1) / 2) * (ta + 40), y + (largo ? 196 : 164), ta, '#fff', COLOR[k.color], v.notas[k.clave]! / 5)); return hoja;
  }
  const { c: hoja, x, carton, a, b, H } = await lienzo(f); let y = nombreEn(x, c.nombre, a, COLOR.rojo, f) + 24; const pieza = largo ? 330 : 250, h = b - y - pieza, w = Math.min(W, h * forma(q, 1.3)); caraEn(x, q, c, (W - w) / 2, y, w, h, carton, true); tirasEn(x, v, (W - w) / 2 + 10, y, w - 20, h * 0.86, carton); subtitulo(x, decir(t), W / 2, y + h - 62, 52); y += h + (largo ? 112 : 92);
  estrellasEn(x, e, W / 2, y, largo ? 82 : 64, carton, s, t > 100); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = TINTA; x.font = `${largo ? 120 : 84}px ${LETRA}`; x.fillText(e.toFixed(1), W / 2, y + (largo ? 206 : 146)); if (largo) mar(x, H - 262, H, COLOR.azul); else olasEn(x, H - 78, COLOR.azul); x.font = `600 30px ${SANS}`; if (largo) { x.fillStyle = '#fff'; subtitulo(x, pie(c, v), W / 2, H - 262 + 60, 32); } return hoja;
};

const fila = (f: Compartido['filas'][number], de: Map<string, Cafe>) => de.get(f.id) ?? ({ id: f.id, nombre: f.nombre ?? 'Café', lat: 0, lon: 0, zona: f.zona ?? '' } as Cafe);
/** El perfil: la lista numerada, del mejor al peor, o los favoritos en foto. */
export const dibujarPerfil = async (estilo: Estilo, p: Compartido, total: number, de: Map<string, Cafe>, fotos: Map<string, string>, f: Formato) => {
  const { c: hoja, x, carton, a, b, H } = await lienzo(f), color = COLOR[p.tapa.color] ?? COLOR.azul, largo = f === 'historia'; let y = renglon(x, 'Los cafés de', a, color, W - 160, largo ? 170 : 110) + 6; y = renglon(x, p.nombre, y, color, W - 120, largo ? 270 : 170) + 30;
  const fin = b - (largo ? 10 : 90);
  if (estilo === 'fotos') {
    const n = Math.min(largo ? 6 : 3, p.filas.length), col = n <= 2 ? n || 1 : n === 4 ? 2 : 3, l = Math.min((W - 24 * (col + 1)) / col, (fin - y) / Math.ceil(n / col) - 96), x0 = (W - l * col - 24 * (col - 1)) / 2;
    for (const [i, q] of p.filas.slice(0, n).entries()) { const c = fila(q, de), u = x0 + (i % col) * (l + 24), w = y + Math.floor(i / col) * (l + 100); x.save(); x.beginPath(); x.rect(u, w, l, l); x.clip(); const cu = await cara(c, fotos.get(c.id)); if (cu.i && !cu.logo) llenar(x, cu.i, u, w, l, l); else caraEn(x, cu, c, u, w, l, l, carton, true); x.restore(); const z = Math.max(22, l * 0.068); x.font = `600 ${z}px ${SANS}`; let m = c.nombre; while (x.measureText(m).width > l - 40) m = `${m.slice(0, -2).trimEnd()}…`; subtitulo(x, m, u + l / 2, w + l - z, z); estrellasEn(x, estrellas(q.total), u + l / 2, w + l + 42, Math.min(30, l * 0.075), carton, semilla(c.id) % 50, q.total > 100); }
  } else {
    const cabe = Math.floor((fin - y) / 62), n = Math.min(p.filas.length, p.filas.length > cabe ? cabe - 1 : cabe), alto = Math.min(104, (fin - y) / (n + (p.filas.length > n ? 1 : 0))), z = Math.min(62, alto * 0.62), r = alto * 0.27; x.textBaseline = 'middle';
    p.filas.slice(0, n).forEach((q, i) => { const c = fila(q, de), m = y + alto * (i + 0.5); x.fillStyle = '#d5d5da'; x.fillRect(60, m + alto / 2 - 1, W - 120, 2); x.textBaseline = 'middle'; x.font = `${z}px ${LETRA}`; x.textAlign = 'right'; x.fillStyle = color; x.fillText(String(i + 1), 130, m + 3); x.textAlign = 'left'; x.fillStyle = TINTA; let t = c.nombre.toUpperCase(); const ancho = W - 160 - 60 - r * 2.12 * 5 - 40; while (x.measureText(t).width > ancho) t = `${t.slice(0, -2).trimEnd()}…`; x.fillText(t, 160, m + 3); estrellasEn(x, estrellas(q.total), W - 60 - r * 5.3, m, r, carton, semilla(c.id) % 50); });
    if (p.filas.length > n) { x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = '#66666b'; x.font = `600 32px ${SANS}`; x.fillText(`y ${p.filas.length - n} más`, 160, y + alto * (n + 0.5)); }
  }
  if (largo) { mar(x, H - 262, H, color); subtitulo(x, `${p.filas.length} de ${total} cafés de Ensenada`, W / 2, H - 200, 36); } else { olasEn(x, H - 78, color); subtitulo(x, `${p.filas.length} de ${total} cafés de Ensenada`, W / 2, H - 116, 30); } return hoja;
};

export const enJpg = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('imagen'))), 'image/jpeg', 0.93));
export const bajar = (b: Blob, nombre: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
/** Abre el menú de compartir con la imagen. Instagram pregunta ahí mismo si es historia o publicación. */
export const mandar = (b: Blob, nombre: string) => mandarArchivo(new File([b], `${nombre}.jpg`, { type: 'image/jpeg' }));
/** En la app nativa el archivo pasa por la carpeta temporal, porque ahí no hay descargas como en Safari. */
export const mandarArchivo = async (f: File): Promise<'mandado' | 'nada' | 'bajado'> => {
  if (Capacitor.isNativePlatform()) { const data = await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok((r.result as string).split(',')[1]); r.onerror = no; r.readAsDataURL(f); }), { uri } = await Filesystem.writeFile({ path: f.name, data, directory: Directory.Cache }); try { await Share.share({ files: [uri] }); return 'mandado'; } catch { return 'nada'; } }
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return 'mandado'; } catch (e) { if ((e as Error).name === 'AbortError') return 'nada'; } } bajar(f, f.name); return 'bajado';
};

export const miPerfil = (): Compartido => { const e = useApp.getState(), m = new Map([...(e.lista?.cafes ?? []), ...e.mios].map((c) => [c.id, c])); return armar(e.nombre || 'Alguien', e.tapa, e.visitas, e.quiero, m, hoy()); };
/** Desde la app del iPhone el link tiene que apuntar a la página, no a la app. */
export const SITIO = Capacitor.isNativePlatform() ? 'https://maurongas.github.io/sobremesa/' : typeof location === 'undefined' ? '' : `${location.origin}${location.pathname}`;
export const miLink = async () => `${SITIO}#v=${await cifrar(miPerfil())}`;

export const losCafes = () => { const e = useApp.getState(); return new Map([...(e.lista?.cafes ?? []), ...e.mios].map((c) => [c.id, c])); };
export const lasFotos = () => new Map(useApp.getState().visitas.filter((v) => v.foto).reverse().map((v) => [v.cafe, v.id]));
export const compartirLink = async () => { const url = await miLink(); if (Capacitor.isNativePlatform()) { try { await Share.share({ title: 'Mis cafés de Ensenada', url }); return 'mandado'; } catch { return 'nada'; } } if (navigator.share) { try { await navigator.share({ title: 'Mis cafés de Ensenada', url }); return 'mandado'; } catch (e) { if ((e as Error).name === 'AbortError') return 'nada'; } } await navigator.clipboard.writeText(url); return 'copiado'; };
