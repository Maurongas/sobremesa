import { describe, expect, it } from 'vitest';
import { alVuelo, CRITERIOS, contar, decir, estrellas, resumir, type Nota, type Visita } from '../src/lib/rubrica';
import { armar, cifrar, descifrar, sacarCodigo } from '../src/lib/enlace';
import type { Cafe } from '../src/lib/datos';

const n = (cafe: Nota | null, atencion: Nota | null, lugar: Nota | null, precio: Nota | null) => ({ cafe, atencion, lugar, precio });
const v = (o: Partial<Visita>): Visita => ({ id: 'v', cafe: 'a', fecha: '2026-12-26', notas: n(4, 4, 4, 4), mas: [], menos: [], creada: 1, ...o });

describe('la cuenta', () => {
  it('los pesos suman 100', () => expect(CRITERIOS.reduce((s, c) => s + c.peso, 0)).toBe(100));
  it('todo en 5 es 100 y todo en 1 es 20', () => { expect(contar(n(5, 5, 5, 5), 0, 0).total).toBe(100); expect(contar(n(1, 1, 1, 1), 0, 0).total).toBe(20); });
  it('el café pesa más que el precio', () => expect(contar(n(5, 3, 3, 1), 0, 0).total).toBeGreaterThan(contar(n(1, 3, 3, 5), 0, 0).total));
  it('lo que no aplica no castiga', () => expect(contar(n(5, 5, null, 5), 0, 0).total).toBe(100));
  it('las partes siempre suman la base', () => { for (const a of [1, 2, 3, 4, 5, null] as const) for (const b of [1, 2, 3, 4, 5, null] as const) for (const c of [1, 3, null] as const) for (const d of [2, 5, null] as const) { const r = contar(n(a, b, c, d), 0, 0); expect(r.partes.reduce((s, p) => s + p.puntos, 0)).toBe(r.base); } });
  it('extras y descuentos tienen tope', () => { expect(contar(n(5, 5, 5, 5), 12, 0).total).toBe(110); expect(contar(n(3, 3, 3, 3), 0, 9).total).toBe(48); expect(contar(n(null, null, null, null), 0, 5).total).toBe(0); });
  it('se dice en cinco estrellas', () => { expect(estrellas(100)).toBe(5); expect(estrellas(87)).toBe(4.4); expect(estrellas(0)).toBe(0); expect(estrellas(110)).toBe(5); expect(decir(102)).toBe('Fuera de serie'); expect(decir(100)).toBe('De los mejores'); });
});

describe('varias visitas', () => {
  it('promedia y deja fuera el día raro', () => expect(resumir([v({}), v({ notas: n(1, 1, 1, 1), raro: 'Estaba llenísimo' })])).toMatchObject({ total: 80, veces: 2, cuentan: 1 }));
  it('si solo hay un día raro, lo enseña', () => expect(resumir([v({ raro: 'Yo traía prisa' })])).toMatchObject({ total: 80, cuentan: 0 }));
  it('la rúbrica manda sobre la lista pegada', () => { const d = v({ notas: n(null, null, null, null), directa: 40 }); expect(resumir([d])).toMatchObject({ total: 40, veces: 1 }); expect(resumir([d, v({})])).toMatchObject({ total: 80, veces: 2 }); });
  it('las estrellas al vuelo terminan donde la cuenta', () => { expect(alVuelo(n(4, 5, 3, null), 'precio', 2) * 20).toBeCloseTo(contar(n(4, 5, 3, 2), 0, 0).total, 0); expect(alVuelo(n(null, null, null, null))).toBe(0); });
  it('sin visitas no hay nada', () => expect(resumir([])).toBeUndefined());
});

describe('el link', () => {
  const cafes: Cafe[] = [{ id: 'cd21f4d3-48ea-48b3-a068-657b77bf3bc7', nombre: 'Aloha', lat: 31.7, lon: -116.5, zona: 'Maneadero' }, { id: 'mio-1', nombre: 'El de la esquina ☕', lat: 31.8, lon: -116.6, zona: 'Centro', mio: true }];
  it('va y vuelve igual, sin notas ni fechas', async () => {
    const p = armar('Ana Ñ', { color: 'azul', figura: 'taza' }, [v({ cafe: cafes[0].id, nota: 'secreto' }), v({ cafe: 'mio-1', notas: n(5, 5, null, 5) })], [cafes[0].id], new Map(cafes.map((c) => [c.id, c])), '2026-12-26');
    expect(JSON.stringify(p)).not.toContain('secreto'); const otro = await descifrar(await cifrar(p), cafes);
    expect(otro).toMatchObject({ nombre: 'Ana Ñ', filas: [{ total: 100, nombre: 'El de la esquina ☕', zona: 'Centro' }, { id: cafes[0].id, total: 80, notas: { cafe: 4 } }], quiero: [cafes[0].id] });
  });
  it('cien cafés caben en un mensaje', async () => { const cs = Array.from({ length: 100 }, (_, i) => ({ ...cafes[0], id: crypto.randomUUID(), nombre: `c${i}` })); expect((await cifrar(armar('A', { color: 'azul', figura: 'taza' }, cs.map((c, i) => v({ cafe: c.id, notas: n(((i % 5) + 1) as Nota, 3, 4, 5) })), [], new Map(cs.map((c) => [c.id, c])), '2026-12-26'))).length).toBeLessThan(2600); });
  it('rechaza basura', async () => { await expect(descifrar('abc', cafes)).rejects.toThrow(); });
  it('encuentra el link en medio de un mensaje', () => { expect(sacarCodigo('mira mis cafés https://x.github.io/sobremesa/#v=ab_C-1 jaja')).toBe('ab_C-1'); expect(sacarCodigo('hola')).toBeUndefined(); });
});
