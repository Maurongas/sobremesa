/** Historias y publicaciones: el mismo diseño en dos rectángulos, uno más alto que el otro. Se dibujan en el teléfono y salen por el menú de compartir, donde está Instagram. */
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { fecha, hoy, acomodar, imagen, type Cafe } from './datos';
import { PLUMAS, type Ave } from './aves';
import { armar, cifrar, type Compartido } from './enlace';
import { cartonPath, COLOR, estrella, olas, rayones, semilla, tintaDe, trazos, type Figura } from './figuras';
import { achicar, juntarCafes, leerFoto, todosPuntos, useApp } from './guardado';
import { CRITERIOS, decir, estrellas, totalDe, type Estampa, type Visita } from './rubrica';
import { renglones } from '../ui/Papel';
import { FIGURA, PEGUES } from '../ui/Calificar';

const W = 1080, LETRA = '"League Gothic"', SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif', MANO = '"Covered By Your Grace"', TINTA = '#0b0b0c';
export type Formato = 'historia' | 'publicacion';
export const ALTO: Record<Formato, number> = { historia: 1920, publicacion: 1350 };
/** Instagram tapa la parte de arriba y la de abajo de una historia: ahí solo va decoración. */
const aire = (f: Formato) => (f === 'historia' ? { a: 236, b: 1920 - 316, k: 1 } : { a: 56, b: 1350 - 172, k: 0.74 });
/** Los papeles donde se puede imprimir. */
export const PAPELES: Record<string, string> = { blanco: '#fff', rojo: COLOR.rojo, azul: COLOR.azul, verde: COLOR.verde, ocre: COLOR.ocre, negro: '#060607', carton: 'carton' };
export interface Aspecto { papel: string; ave?: Ave; estampas?: Estampa[]; frase?: string }
type C = CanvasRenderingContext2D;
type Papel = CanvasPattern | string;
const traer = (src: string, cors = true) => new Promise<HTMLImageElement | undefined>((ok) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(undefined); i.src = src; });
const lienzo = async (f: Formato, fondo = '#fff') => { const c = document.createElement('canvas'), H = ALTO[f]; c.width = W; c.height = H; const x = c.getContext('2d')!; await Promise.all([document.fonts.load(`100px ${LETRA}`, 'Ññ'), document.fonts.load(`40px ${MANO}`, 'Ññ')]); const k = await traer('./carton.webp', false), carton: Papel = k ? x.createPattern(k, 'repeat')! : '#c19a6b'; x.fillStyle = fondo === 'carton' ? carton : fondo; x.fillRect(0, 0, W, H); return { c, x, carton, H, ...aire(f) }; };
const tam = (x: C, t: string, ancho: number, max: number) => { x.font = `100px ${LETRA}`; return Math.min(max, (ancho / x.measureText(t.toUpperCase()).width) * 100); };
/** Un renglón que llena el ancho. Regresa dónde termina. */
const renglon = (x: C, t: string, y: number, color: string, ancho = W - 120, max = 300) => { const s = tam(x, t, ancho, max); x.font = `${s}px ${LETRA}`; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; const m = x.measureText('H').actualBoundingBoxAscent, acento = /[ÁÉÍÓÚÑÜ]/.test(t.toUpperCase()) ? s * 0.16 : 0; x.fillText(t.toUpperCase(), W / 2, y + acento + m); return y + acento + m + s * 0.1; };
const nombreEn = (x: C, n: string, y: number, color: string, k: number) => { const l = renglones(n), max = [0, 300, 230, 170][l.length] * (k < 1 ? 0.72 : 1); for (const t of l) y = renglon(x, t, y, color, W - 120, max) + 10 * k; return y; };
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
  if (!i) { const s = semilla(c.id); x.fillStyle = tintaDe(c.id); x.fillRect(a, b, w, h); figuraEn(x, (['taza', 'pez', 'sol', 'casa'] as const)[s % 4], a + w / 2, b + h / 2, Math.min(w, h) * 0.8, carton, '#0b0b0c', 0.8); return; }
  if (logo) { const l = acomodar(c.caja!, w, h, letrero); x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.fillStyle = c.fondo!; x.fillRect(a, b, w, h); const o = i.width * 0.018, d = l.lado * 0.018; x.drawImage(i, o, o, i.width - o * 2, i.height - o * 2, a + l.x + d, b + l.y + d, l.lado - d * 2, l.lado - d * 2); x.restore(); return; }
  const r = i.width / i.height, m = w / h; if (Math.min(r / m, m / r) > 0.72) return llenar(x, i, a, b, w, h);
  // No cabe sin cortarla de más: va completa y a los lados sigue ella misma, borrosa. Safari no tiene ctx.filter, así que se borra encogiéndola.
  let t: HTMLCanvasElement | HTMLImageElement = i; for (const n of [18, 60]) { const k = document.createElement('canvas'); k.width = n; k.height = Math.max(4, Math.round(n / m)); const q = k.getContext('2d')!; q.imageSmoothingQuality = 'high'; llenar(q, t, 0, 0, k.width, k.height); t = k; }
  x.save(); x.imageSmoothingQuality = 'high'; x.drawImage(t, a, b, w, h); x.fillStyle = '#06060766'; x.fillRect(a, b, w, h); const e = Math.min(w / i.width, h / i.height); x.drawImage(i, a + (w - i.width * e) / 2, b + (h - i.height * e) / 2, i.width * e, i.height * e); x.restore();
};

const tiraEn = (x: C, t: string, a: number, b: number, g: number, fondo: Papel, letra: string, s = 46) => { x.save(); x.font = `${s}px ${MANO}`; x.textAlign = 'left'; x.textBaseline = 'middle'; const w = x.measureText(t).width + s * 1.1; x.translate(Math.min(a, W - w - 30) + w / 2, b); x.rotate((g * Math.PI) / 180); x.shadowColor = '#0006'; x.shadowBlur = 10; x.shadowOffsetY = 4; x.fillStyle = fondo; x.fillRect(-w / 2, -s * 0.8, w, s * 1.6); x.shadowColor = 'transparent'; x.fillStyle = letra; x.fillText(t, -w / 2 + s * 0.55, s * 0.06); x.restore(); };
const tirasEn = (x: C, v: Visita, a: number, b: number, w: number, h: number, carton: Papel, k = 1) => { const e = useApp.getState(), l = [...v.mas.map((id) => [todosPuntos(e, 'mas'), id] as const), ...v.menos.map((id) => [todosPuntos(e, 'menos'), id] as const)]; l.slice(0, 6).forEach(([de, id], i) => { const t = de.find((p) => p.id === id)?.texto, [px, py, g] = PEGUES[i], no = v.menos.includes(id); if (t) tiraEn(x, t, a + (w * px) / 100, b + (h * py) / 100 + 40 * k, g, no ? COLOR.rojo : carton, no ? '#fff' : TINTA, 46 * k); }); };
const pie = (c: Cafe, v: Visita) => [c.zona, v.fecha && fecha(v.fecha, { day: 'numeric', month: 'long', year: 'numeric' })].filter(Boolean).join(', ');
/** Un ave parada en y, con su orilla blanca de calcomanía. */
const aveEn = (x: C, ave: Ave, cx: number, y: number, t: number, voltea = false) => { x.save(); x.translate(cx, y - t * 0.95); x.scale(((voltea ? -1 : 1) * t) / 200, t / 200); x.translate(-100, 0); x.lineJoin = x.lineCap = 'round'; x.save(); x.shadowColor = '#0006'; x.shadowBlur = 10; x.shadowOffsetY = 4; x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 20; for (const p of PLUMAS[ave]) { const d = new Path2D(p.d); x.stroke(d); x.shadowColor = 'transparent'; if (p.f) x.fill(d); } x.restore(); for (const p of PLUMAS[ave]) { const d = new Path2D(p.d); if (p.f) { x.fillStyle = p.f; x.fill(d); } if (p.s !== 0) { x.strokeStyle = p.c ?? TINTA; x.lineWidth = p.s ?? 5; x.stroke(d); } } x.restore(); };
/** Las estampas en fila, con lo que quieren decir. Si no caben se encogen juntas. */
const estampasEn = (x: C, l: Estampa[], cx: number, cy: number, r: number) => {
  const mide = (s: number) => l.map((e) => { x.font = `${s * 0.92}px ${MANO}`; const t = e.texto ? x.measureText(e.texto).width + s * 0.9 : 0, g = e.trazo || e.signo ? s * 2 : 0; return { t, g, w: t + g - (t && g ? s * 0.34 : 0) }; }); let m = mide(r), ancho = m.reduce((n, q) => n + q.w, 0) + (l.length - 1) * r * 0.5; if (ancho > W - 110) { r *= (W - 110) / ancho; m = mide(r); ancho = m.reduce((n, q) => n + q.w, 0) + (l.length - 1) * r * 0.5; }
  let a = cx - ancho / 2; l.forEach((e, i) => { const { t, g, w } = m[i]; x.save(); x.translate(a + w / 2, cy); x.rotate((((semilla(e.id) % 7) - 3) * Math.PI) / 180); x.translate(-w / 2, 0); x.shadowColor = '#0006'; x.shadowBlur = 9; x.shadowOffsetY = 4; x.fillStyle = '#ffe071'; if (t) x.fillRect(g ? g - r * 0.34 : 0, -r * 0.66, t, r * 1.32); if (g) { x.fillStyle = '#fff'; x.beginPath(); x.arc(r, 0, r, 0, 7); x.fill(); } x.shadowColor = 'transparent';
    if (e.trazo) { x.save(); x.translate(r * 0.32, -r * 0.68); x.scale((r * 1.36) / 100, (r * 1.36) / 100); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 9; x.strokeStyle = COLOR[e.color] ?? COLOR.azul; x.stroke(new Path2D(e.trazo)); x.restore(); } else if (e.signo) { x.font = `${r * 1.2}px ${SANS}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = COLOR[e.color] ?? TINTA; x.fillText(e.signo, r, r * 0.08); }
    if (t) { x.font = `${r * 0.92}px ${MANO}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = TINTA; x.fillText(e.texto, (g ? g - r * 0.34 : 0) + r * (g ? 0.5 : 0.45), r * 0.05); } x.restore(); a += w + r * 0.5; });
};
/** Lo de abajo, igual en los dos formatos: el mar, el letrero y el ave parada en la orilla. */
const orilla = (x: C, H: number, f: Formato, color: string, t: string, ave?: Ave) => { const y = f === 'historia' ? H - 262 : H - 118, k = f === 'historia' ? 1 : 0.74; mar(x, y, H, color); subtitulo(x, t, W / 2, f === 'historia' ? y + 66 : y + 62, 34 * (k < 1 ? 0.88 : 1)); if (ave) aveEn(x, ave, W - 128, y + 14, 178 * k); };

export type Estilo = 'cartel' | 'pelicula' | 'collage' | 'lista' | 'fotos';
export const ESTILOS: Record<Estilo, string> = { cartel: 'Cartel', pelicula: 'Película', collage: 'Recortes', lista: 'Lista', fotos: 'Fotos' };
export const PAPEL_DE: Record<Estilo, string> = { cartel: 'blanco', pelicula: 'negro', collage: 'carton', lista: 'blanco', fotos: 'blanco' };

/** Una visita en tres looks. Todo se mide con `k`, así que historia y publicación son el mismo diseño con distinta altura. */
export const dibujarVisita = async (estilo: Estilo, v: Visita, c: Cafe, f: Formato, look: Aspecto = { papel: PAPEL_DE[estilo] }) => {
  const t = totalDe(v), e = estrellas(t), foto = v.foto ? v.id : undefined, s = v.creada % 50, q = await cara(c, foto), papel = PAPELES[look.papel] ? look.papel : PAPEL_DE[estilo], claro = papel === 'blanco' || papel === 'carton', { c: hoja, x, carton, a, b, H, k } = await lienzo(f, PAPELES[papel]);
  const letra = papel === 'blanco' ? COLOR.rojo : claro ? TINTA : '#fff', tinta = claro ? TINTA : '#fff', estr: Papel = papel === 'carton' ? '#fff' : carton, lapiz = claro ? '#0b0b0c88' : '#ffffff99', borde = papel === 'carton' ? TINTA : claro ? '#7a5630' : '#e0bd8c', agua = papel === 'azul' ? COLOR.rojo : papel === 'negro' ? '#1c1c20' : COLOR.azul, est = look.estampas ?? [], extra = est.length ? 112 * k : 0;
  const frase = (cx: number, y: number) => { if (look.frase) { x.font = `${54 * k}px ${MANO}`; let m = look.frase; const w = x.measureText(m).width; const z = Math.min(54 * k, (54 * k * (W - 240)) / w); tiraEn(x, m, cx - (w * z) / (54 * k) / 2 - z * 0.55, y, -2.2, '#ffe071', TINTA, z); } };
  const alPie = (y: number, r: number, conNumero: boolean) => { estrellasEn(x, e, W / 2, y, r, estr, s, t > 100, lapiz, borde); if (conNumero) { x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = tinta; x.font = `${112 * k}px ${LETRA}`; x.fillText(e.toFixed(1), W / 2, y + r + 106 * k); } if (est.length) estampasEn(x, est.slice(0, 4), W / 2, y + r + (conNumero ? 172 : 66) * k, 46 * k); };
  if (estilo === 'pelicula') {
    const y = nombreEn(x, c.nombre, a, letra, k) + 30 * k, h = b - y - 200 * k - extra; caraEn(x, q, c, 0, y, W, h, carton, true);
    const g = x.createLinearGradient(0, y + h - 260 * k, 0, y + h); g.addColorStop(0, '#06060700'); g.addColorStop(1, '#060607cc'); x.fillStyle = g; x.fillRect(0, y + h - 260 * k, W, 260 * k); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 600 ${58 * k}px ${SANS}`; x.lineWidth = 9 * k; x.lineJoin = 'round'; x.strokeStyle = TINTA; const dice = look.frase || decir(t); if (x.measureText(dice).width > W - 120) x.font = `italic 600 ${(58 * k * (W - 120)) / x.measureText(dice).width}px ${SANS}`; x.strokeText(dice, W / 2, y + h - 74 * k); x.fillStyle = '#fff'; x.fillText(dice, W / 2, y + h - 74 * k);
    alPie(y + h + 106 * k, 74 * k, false); orilla(x, H, f, agua, pie(c, v), look.ave); return hoja;
  }
  if (estilo === 'collage') {
    const l = renglones(c.nombre), st = 190 * k; let y = a; l.forEach((r, i) => { const z = tam(x, r, W - 260, l.length > 2 ? st * 0.72 : st), g = (i % 2 ? 1.3 : -1.6) * (Math.PI / 180); x.font = `${z}px ${LETRA}`; const w = x.measureText(r.toUpperCase()).width + 70 * k, h = z * 1.12; x.save(); x.translate(W / 2 + (i % 2 ? 26 : -18), y + h / 2); x.rotate(g); x.shadowColor = '#0007'; x.shadowBlur = 16; x.shadowOffsetY = 7; x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent'; x.fillStyle = COLOR.rojo; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.toUpperCase(), 0, z * 0.05); x.restore(); y += h * 0.94; });
    const ta = 150 * k, h = b - y - 430 * k - extra, w = Math.min(W - 150, h * forma(q, 1.12)); x.save(); x.translate(W / 2, y + 30 * k + h / 2); x.rotate(-0.032); x.shadowColor = '#0008'; x.shadowBlur = 26; x.shadowOffsetY = 12; x.fillStyle = '#fff'; x.fillRect(-w / 2 - 22, -h / 2 - 22, w + 44, h + 44); x.shadowColor = 'transparent'; caraEn(x, q, c, -w / 2, -h / 2, w, h, carton, true); x.restore(); tirasEn(x, v, (W - w) / 2 - 20, y + 26 * k, w, h, '#ffe071', k); subtitulo(x, decir(t), W / 2, y + h + 26 * k, 48 * k); frase(W / 2, y + h - 62 * k);
    y += h + 150 * k; const ps = CRITERIOS.filter((z) => v.notas[z.clave]); if (ps.length) { ps.forEach((z, i) => figuraEn(x, FIGURA[z.clave], W / 2 + (i - (ps.length - 1) / 2) * (ta + 40 * k), y + 176 * k, ta, '#fff', COLOR[z.color], v.notas[z.clave]! / 5)); estrellasEn(x, e, W / 2, y, 74 * k, estr, s, t > 100, lapiz, borde); if (est.length) estampasEn(x, est.slice(0, 4), W / 2, y + 306 * k, 46 * k); } else alPie(y, 90 * k, true);
    orilla(x, H, f, agua, pie(c, v), look.ave); return hoja;
  }
  let y = nombreEn(x, c.nombre, a, letra, k) + 20 * k; const h = b - y - 306 * k - extra, w = Math.min(W, h * forma(q, 1.6)); caraEn(x, q, c, (W - w) / 2, y, w, h, carton, true); tirasEn(x, v, (W - w) / 2 + 10, y, w - 20, h * 0.86, papel === 'carton' ? '#ffe071' : carton, k); subtitulo(x, decir(t), W / 2, y + h - 56 * k, 52 * k); frase(W / 2, y + h - 138 * k);
  alPie(y + h + 106 * k, 80 * k, true); orilla(x, H, f, agua, pie(c, v), look.ave); return hoja;
};

const fila = (f: Compartido['filas'][number], de: Map<string, Cafe>) => de.get(f.id) ?? ({ id: f.id, nombre: f.nombre ?? 'Café', lat: 0, lon: 0, zona: f.zona ?? '' } as Cafe);
/** El perfil: la lista numerada, del mejor al peor, o los favoritos en foto. Abajo firma quien la hizo, con su foto y su ave. */
export const dibujarPerfil = async (estilo: Estilo, p: Compartido, total: number, de: Map<string, Cafe>, fotos: Map<string, string>, f: Formato, look: Aspecto = { papel: 'blanco' }, yo?: Blob) => {
  const papel = PAPELES[look.papel] ? look.papel : 'blanco', claro = papel === 'blanco' || papel === 'carton', { c: hoja, x, carton, a, b, H, k } = await lienzo(f, PAPELES[papel]), suyo = COLOR[p.tapa.color] ?? COLOR.azul, color = papel === 'blanco' ? suyo : claro ? TINTA : '#fff', tinta = claro ? TINTA : '#fff', estr: Papel = papel === 'carton' ? '#fff' : carton, borde = papel === 'carton' ? TINTA : claro ? '#7a5630' : '#e0bd8c', lapiz = claro ? '#0b0b0c77' : '#ffffff99', agua = PAPELES[papel] === suyo ? (suyo === COLOR.azul ? COLOR.rojo : COLOR.azul) : suyo;
  let y = renglon(x, 'Los cafés de', a, color, W - 160, 150 * k) + 6 * k; y = renglon(x, p.nombre, y, color, W - 120, 250 * k) + 22 * k; if (look.frase) { const w = (x.font = `${58 * k}px ${MANO}`, x.measureText(look.frase).width), z = Math.min(58 * k, (58 * k * (W - 200)) / w); tiraEn(x, look.frase, W / 2 - (w * z) / (58 * k) / 2 - z * 0.55, y + 44 * k, -1.8, '#ffe071', TINTA, z); y += 112 * k; } const est = new Map((look.estampas ?? []).map((e) => [e.id, e])), fin = b - 34 * k;
  if (estilo === 'fotos') {
    const n = Math.min(f === 'historia' ? 6 : 3, p.filas.length), col = n <= 2 ? n || 1 : n === 4 ? 2 : 3, l = Math.min((W - 24 * (col + 1)) / col, (fin - y) / Math.ceil(n / col) - 96), x0 = (W - l * col - 24 * (col - 1)) / 2;
    for (const [i, q] of p.filas.slice(0, n).entries()) { const c = fila(q, de), u = x0 + (i % col) * (l + 24), w = y + Math.floor(i / col) * (l + 100); x.save(); x.beginPath(); x.rect(u, w, l, l); x.clip(); const cu = await cara(c, fotos.get(c.id)); if (cu.i && !cu.logo) llenar(x, cu.i, u, w, l, l); else caraEn(x, cu, c, u, w, l, l, carton, true); x.restore(); const z = Math.max(22, l * 0.068); x.font = `600 ${z}px ${SANS}`; let m = c.nombre; while (x.measureText(m).width > l - 40) m = `${m.slice(0, -2).trimEnd()}…`; subtitulo(x, m, u + l / 2, w + l - z, z); const suyas = (q.estampas ?? []).flatMap((id) => est.get(id) ?? []).slice(0, 2).map((g) => (g.trazo || g.signo ? { ...g, texto: '' } : g)); if (suyas.length) estampasEn(x, suyas, u + l * 0.8, w + l * 0.14, Math.max(26, l * 0.1)); estrellasEn(x, estrellas(q.total), u + l / 2, w + l + 42, Math.min(30, l * 0.075), estr, semilla(c.id) % 50, q.total > 100, lapiz, borde); }
  } else {
    const cabe = Math.floor((fin - y) / (62 * (k < 1 ? 0.9 : 1))), n = Math.min(p.filas.length, p.filas.length > cabe ? cabe - 1 : cabe), alto = Math.min(104, (fin - y) / (n + (p.filas.length > n ? 1 : 0))), z = Math.min(62, alto * 0.62), r = alto * 0.27; x.textBaseline = 'middle';
    p.filas.slice(0, n).forEach((q, i) => { const c = fila(q, de), m = y + alto * (i + 0.5), signos = (q.estampas ?? []).flatMap((id) => est.get(id) ?? []).filter((g) => g.trazo || g.signo).slice(0, 2), hueco = signos.length * alto * 0.72; x.fillStyle = claro ? '#0b0b0c2b' : '#ffffff40'; x.fillRect(60, m + alto / 2 - 1, W - 120, 2); x.textBaseline = 'middle'; x.font = `${z}px ${LETRA}`; x.textAlign = 'right'; x.fillStyle = color; x.fillText(String(i + 1), 130, m + 3); x.textAlign = 'left'; x.fillStyle = tinta; let t = c.nombre.toUpperCase(); const ancho = W - 160 - 60 - r * 2.12 * 5 - 40 - hueco; while (x.measureText(t).width > ancho) t = `${t.slice(0, -2).trimEnd()}…`; const w = x.measureText(t).width; x.fillText(t, 160, m + 3); signos.forEach((g, j) => estampasEn(x, [{ ...g, texto: '' }], 160 + w + alto * (0.5 + j * 0.72), m, alto * 0.33)); estrellasEn(x, estrellas(q.total), W - 60 - r * 5.3, m, r, estr, semilla(c.id) % 50, false, lapiz, borde); });
    if (p.filas.length > n) { x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = tinta; x.font = `600 32px ${SANS}`; x.fillText(`y ${p.filas.length - n} más`, 160, y + alto * (n + 0.5)); }
  }
  orilla(x, H, f, agua, `${p.filas.length} de ${total} cafés de Ensenada`, look.ave);
  if (yo) { const u = URL.createObjectURL(yo), i = await traer(u, false); URL.revokeObjectURL(u); if (i) { const r = 104 * k, cx = 132, cy = (f === 'historia' ? H - 262 : H - 118) - r * 0.18; x.save(); x.shadowColor = '#0007'; x.shadowBlur = 16; x.shadowOffsetY = 6; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.shadowColor = 'transparent'; x.beginPath(); x.arc(cx, cy, r - 10 * k, 0, 7); x.clip(); llenar(x, i, cx - r, cy - r, r * 2, r * 2); x.restore(); } }
  return hoja;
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

export const losCafes = () => new Map(juntarCafes(useApp.getState()).map((c) => [c.id, c]));
/** La foto de perfil en chiquito, para que quepa dentro del link. */
const carita = async () => { const f = useApp.getState().cara ? await leerFoto('yo') : undefined; if (!f) return; let b = f; try { b = await achicar(f, 88); } catch { return; } const r = new FileReader(); return new Promise<string | undefined>((ok) => { r.onload = () => ok((r.result as string).split(',')[1]); r.onerror = () => ok(undefined); r.readAsDataURL(b); }); };
export const miPerfil = (cara?: string): Compartido => { const e = useApp.getState(); return armar(e.nombre || 'Alguien', e.tapa, e.visitas, e.quiero, losCafes(), hoy(), { frase: e.frase.trim() || undefined, ave: e.ave, cara, estampas: e.estampas }); };
/** Desde la app del iPhone el link tiene que apuntar a la página, no a la app. */
export const SITIO = Capacitor.isNativePlatform() ? 'https://maurongas.github.io/sobremesa/' : typeof location === 'undefined' ? '' : `${location.origin}${location.pathname}`;
export const miLink = async () => `${SITIO}#v=${await cifrar(miPerfil(useApp.getState().look.foto ? await carita() : undefined))}`;

export const lasFotos = () => new Map(useApp.getState().visitas.filter((v) => v.foto).reverse().map((v) => [v.cafe, v.id]));
export const compartirLink = async () => { const url = await miLink(); if (Capacitor.isNativePlatform()) { try { await Share.share({ title: 'Mis cafés de Ensenada', url }); return 'mandado'; } catch { return 'nada'; } } if (navigator.share) { try { await navigator.share({ title: 'Mis cafés de Ensenada', url }); return 'mandado'; } catch (e) { if ((e as Error).name === 'AbortError') return 'nada'; } } await navigator.clipboard.writeText(url); return 'copiado'; };
