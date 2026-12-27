/** Lo que está «recortado y dibujado a mano»: contornos para el cartón, y rayones de plumón que los rellenan. Caja de 300 × 300. */
const azar = (s: number) => () => (((s = (s * 16807) % 2147483647) - 1) / 2147483646);
export const semilla = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 1) || 1; };

/** Una estrella de cinco picos cortada con tijeras: centrada en 0,0 y de unos 100 de radio. Con la misma semilla sale siempre igual. */
export const estrella = (s: number) => { const r = azar(s * 7919 + 13); for (let i = 0; i < 3; i++) r(); return `M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5 + (r() - 0.5) * 0.13, d = i % 2 ? 43 + r() * 7 : 92 + r() * 11; return `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`; }).join('L')}Z`; };

const redonda = (() => { const r = azar(41); return `M${Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, d = 86 + (r() - 0.5) * 5; return `${(150 + Math.cos(a) * d).toFixed(1)} ${(158 + Math.sin(a) * d).toFixed(1)}`; }).join('L')}Z`; })();

/** El contorno que se rellena. */
export const cartonPath = {
  taza: 'M80 90 L90 216 Q92 238 114 238 L188 238 Q210 238 212 216 L222 90 Z',
  campana: 'M58 212 C56 136 104 96 150 95 C198 96 243 138 242 212 Z',
  sillon: 'M76 136 Q72 84 114 84 L188 82 Q228 84 225 136 Q254 138 252 168 L250 226 L50 227 L48 168 Q48 138 76 136 Z',
  moneda: redonda,
  pez: 'M44 158 C80 98 160 92 206 142 L254 104 L246 160 L256 214 L206 174 C160 224 82 216 44 158 Z',
  sol: 'M150 66 L171 104 L212 88 L206 131 L249 143 L216 171 L238 208 L195 209 L186 251 L152 224 L118 251 L108 209 L64 210 L86 172 L52 144 L94 130 L88 88 L130 104 Z',
  casa: 'M62 142 L150 72 L240 140 L232 234 L68 236 Z',
  estrella: 'M150 58 L177 118 L244 126 L195 170 L209 238 L150 204 L90 239 L104 171 L55 127 L122 119 Z',
} as const;
export type Figura = keyof typeof cartonPath;

/** Lo que se dibuja encima con plumón negro. */
export const trazos: Record<Figura, string> = {
  taza: 'M218 118 C270 104 276 200 211 198 M118 66 C108 52 128 46 118 30 M150 68 C140 52 160 46 150 28 M182 66 C172 52 192 46 182 30',
  campana: 'M40 230 L260 228 M150 94 L150 76 M136 72 C138 58 164 58 164 72 C164 80 138 82 136 72 M254 106 L272 90 M46 106 L30 90 M264 136 L286 130 M36 136 L14 130',
  sillon: 'M76 137 C96 140 98 150 98 172 L98 226 M225 137 C206 140 203 150 203 172 L203 226 M98 184 L203 183 M66 228 L62 250 M234 228 L238 250',
  moneda: 'M176 128 C168 114 128 114 128 138 C128 162 176 152 176 178 C176 204 130 202 122 186 M150 104 L150 214',
  pez: 'M84 148 C86 146 90 146 91 149 M118 120 C130 142 130 174 118 196 M148 132 C158 148 158 168 148 184',
  sol: 'M150 112 C184 112 196 142 190 168 C184 198 128 206 112 172 C100 142 120 112 150 112',
  casa: 'M128 235 L128 178 L172 177 L173 235 M46 156 L150 72 L256 154 M186 96 L186 68 L206 68 L206 112',
  estrella: '',
};

/** Un solo rayón en zigzag, de abajo hacia arriba, que tapa la figura completa. `pathLength` lo revela por partes. */
const rayon = (y0: number, y1: number, s: number) => { const r = azar(s), n = Math.round((y1 - y0) / 11), p: string[] = []; for (let i = 0; i <= n; i++) { const y = y1 - ((y1 - y0) * i) / n, l = i % 2 === 0; p.push(`${((l ? 34 : 266) + (r() - 0.5) * 9).toFixed(1)} ${(y + (l ? 7 : -7) + (r() - 0.5) * 5).toFixed(1)}`); } return `M${p[0]}${p.slice(1).map((q, i) => `Q${(150 + (r() - 0.5) * 60).toFixed(1)} ${(y1 - ((y1 - y0) * (i + 0.5)) / n + (r() - 0.5) * 9).toFixed(1)} ${q}`).join('')}`; };
export const alto: Record<Figura, [number, number]> = { taza: [88, 240], campana: [92, 214], sillon: [80, 230], moneda: [70, 246], pez: [90, 218], sol: [62, 254], casa: [70, 238], estrella: [56, 240] };
/** Tres versiones casi iguales: al alternarlas, el dibujo «respira» como en una animación cuadro por cuadro. */
export const rayones = Object.fromEntries((Object.keys(cartonPath) as Figura[]).map((f) => [f, [11, 23, 37].map((s) => rayon(...alto[f], s * 101))])) as Record<Figura, string[]>;

/** Olas de plumón, también en tres versiones. Se repiten cada 400. */
export const olas = [3, 9, 17].map((s) => { const r = azar(s * 577); return [0, 1, 2].map((k) => { let d = `M-8 ${12 + k * 11}`, y = 0; for (let i = 0; i < 9; i++) { const a = (r() - 0.5) * 2.6; d += ` q${(12 + r() * 3).toFixed(1)} ${(-11 - r() * 5).toFixed(1)} ${46 - (i % 2)} ${(a - y).toFixed(1)}`; y = a; } return d; }); });

export const COLOR: Record<string, string> = { azul: '#0a4cff', rojo: '#a50f22', verde: '#2c7a45', ocre: '#a45f00', negro: '#0b0b0c' };
export const FIGURAS: Figura[] = ['taza', 'pez', 'sol', 'estrella', 'casa', 'sillon'];

/** Orilla de papel rasgado, de 400 de ancho: la fibra clara y, encima, la hoja de abajo. */
export const rasgado = (s: number, alto = 26) => [0, 5].map((baja, k) => { const r = azar(s * 977 + k * 31 + 7); let y = 9, d = `M0 ${alto} L0 ${(y + baja).toFixed(1)}`; for (let x = 0; x < 400; ) { x = Math.min(400, x + 4 + r() * 11); y = Math.max(3, Math.min(15, y + (r() - 0.5) * 7)); d += ` L${x.toFixed(1)} ${(y + baja).toFixed(1)}`; } return `${d} L400 ${alto} Z`; });
/** Los cuatro plumones con los que se imprime todo. */
export const TINTAS = [COLOR.rojo, COLOR.azul, COLOR.verde, COLOR.ocre];
export const tintaDe = (id: string) => TINTAS[(semilla(id) >> 4) % 4];
