import { describe, expect, it } from 'vitest';
import { adoptar, candidatos, igualdad, leerLista, PARECE } from '../src/lib/lista';
import type { Cafe } from '../src/lib/datos';
import type { Guardado } from '../src/lib/guardado';

const c = (nombre: string): Cafe => ({ id: nombre, nombre, lat: 31.86, lon: -116.6, zona: 'Centro' }), mejor = (t: string, l: string[]) => { const x = candidatos(t, l.map(c))[0]; return x && x.s >= PARECE ? x.c.nombre : undefined; };

describe('una lista pegada de Notas', () => {
  it('lee número, nombre, estrellas y cruces', () => expect(leerLista('Cafés\n\n 1. El Faro⭐️⭐️⭐️⭐️\n2. Marea ❌\n10) Café 21 ⭐⭐½\n- Niebla: 3/5\n• La Barca 4.5 estrellas\n12. Sin probar\nnota suelta')).toEqual([
    { nombre: 'El Faro', estrellas: 4 }, { nombre: 'Marea', cruz: true }, { nombre: 'Café 21', estrellas: 2.5 }, { nombre: 'Niebla', estrellas: 3 }, { nombre: 'La Barca', estrellas: 4.5 }, { nombre: 'Sin probar' }]));
  it('nunca pasa de cinco', () => expect(leerLista('1. Uno ⭐⭐⭐⭐⭐⭐⭐')[0].estrellas).toBe(5));
  it('encuentra aunque falte «café», un acento o una letra', () => { const l = ['Café Marea Alta', 'The Coffee Wheel', 'Raíces Café', 'Café con Leche', 'Barra D Cafe']; expect(mejor('raices', l)).toBe('Raíces Café'); expect(mejor('The coffe wheels', l)).toBe('The Coffee Wheel'); expect(mejor('marea', l)).toBe('Café Marea Alta'); expect(mejor('Cafe con leche', l)).toBe('Café con Leche'); });
  it('no inventa parecidos', () => { const l = ['Café Marea Alta', 'La Barca', 'Café del Puerto']; expect(mejor('El de la esquina', l)).toBeUndefined(); expect(mejor('Café', l)).toBeUndefined(); expect(igualdad('Aura', 'Aurora Café')).toBeLessThan(PARECE); });
  it('el agregado sin ubicación se junta solo si hay uno igual', () => { const g = { mios: [{ ...c('Niebla'), id: 'mio-1', lat: 0, lon: 0 }], visitas: [], quiero: ['mio-1'] } as unknown as Guardado; expect(adoptar(g, [c('Niebla')]).quiero).toEqual(['Niebla']); expect(adoptar(g, [c('Niebla'), { ...c('Niebla'), id: 'otro' }])).toEqual({}); });
});
