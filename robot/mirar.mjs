/**
 * Mira la imagen de un café para que la app la acomode sin cortarla.
 * Si es un logo con fondo liso devuelve el color del fondo y la caja del dibujo, en porcentajes: [x, y, ancho, alto].
 * `cortada`: el negocio la subió con letras fuera de la orilla. `vacia`: es un color sin nada.
 */
import sharp from 'sharp';
const N = 160, m = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
export const mirar = async (datos) => {
  const p = await sharp(datos).flatten({ background: '#ffffff' }).resize(N, N, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer(), en = (x, y) => [0, 1, 2].map((k) => p[(y * N + x) * 3 + k]);
  const lados = [(i) => en(i, 1), (i) => en(N - 2, i), (i) => en(i, N - 2), (i) => en(1, i)].map((f) => Array.from({ length: N }, (_, i) => f(i)));
  const fondo = [0, 1, 2].map((k) => m(lados.flat().map((c) => c[k]))), lejos = (c) => Math.hypot(...c.map((v, k) => v - fondo[k])), lisos = lados.map((l) => l.filter((c) => lejos(c) < 34).length / N), liso = lisos.reduce((a, b) => a + b) / 4;
  let igual = 0; for (let k = 0; k < p.length; k += 3) if (Math.hypot(p[k] - fondo[0], p[k + 1] - fondo[1], p[k + 2] - fondo[2]) < 30) igual++;
  if (igual > N * N * 0.988) return { vacia: true };
  // Un sello que llena el cuadro roza parejo los cuatro lados y deja libres las esquinas.
  const min = Math.min(...lisos), sello = min > 0.45 && Math.max(...lisos) - min < 0.16 && [en(2, 2), en(N - 3, 2), en(2, N - 3), en(N - 3, N - 3)].every((c) => lejos(c) < 34);
  if (!sello && (min < 0.7 || liso < 0.8)) return {};
  const filas = Array(N).fill(0), cols = Array(N).fill(0);
  // La orilla no cuenta: muchas imágenes traen ahí una rayita.
  for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) if (lejos(en(x, y)) > 30) { filas[y]++; cols[x]++; }
  const orillas = (l) => [l.findIndex((v) => v > 1), l.findLastIndex((v) => v > 1)], [x0, x1] = orillas(cols), [y0, y1] = orillas(filas), pc = (v) => Math.round((v / N) * 100);
  // Un sello redondo roza la orilla al centro, y un listón sale parejo por los dos lados. Una letra cortada, no.
  const tramos = (l) => { const t = []; l.forEach((c, i) => { if (lejos(c) < 130) return; const u = t.at(-1); if (u && i - u[1] <= 3) u[1] = i; else t.push([i, i]); }); return t.filter(([a, b]) => b > a && a > 3 && b < N - 4).map(([a, b]) => (a + b) / 2); }, der = tramos(lados[1]), izq = tramos(lados[3]), sola = (de, otro) => de.some((c) => Math.abs(c - N / 2) > N * 0.1 && !otro.some((o) => Math.abs(o - c) < N * 0.05));
  return { fondo: `#${fondo.map((v) => v.toString(16).padStart(2, '0')).join('')}`, caja: [pc(x0), pc(y0), pc(x1 + 1 - x0), pc(y1 + 1 - y0)], ...(liso > 0.9 && (sola(der, izq) || sola(izq, der)) ? { cortada: true } : {}) };
};
