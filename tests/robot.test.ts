import { describe, expect, it } from 'vitest';
// @ts-expect-error el robot es JavaScript a secas
import { continuar, esCafe, juntar, leer, mismo, zona } from '../robot/limpiar.mjs';

const c = (o: object) => ({ id: 'a', nombre: 'Breve Café', lat: 31.8656, lon: -116.6283, seguro: 0.9, ...o });

describe('qué cuenta como café', () => {
  it('acepta cafés y restaurantes que se llaman café', () => { expect(esCafe({ nombre: 'eme', giro: 'cafe' })).toBe(true); expect(esCafe({ nombre: 'Tostato Gastro Café', giro: 'mexican_restaurant' })).toBe(true); });
  it('rechaza lo que Overture clasifica mal', () => { for (const nombre of ['Laboratorios Núñez - Clinical Laboratory', 'Cofepris Ensenada', 'KFC', 'Eskala Gasolineras', 'Cafe/internet EL olivo', 'Zeus Cibercafe Papeleria']) expect(esCafe({ nombre, giro: 'cafe' })).toBe(false); expect(esCafe({ nombre: 'Tacos El Fénix', giro: 'mexican_restaurant' })).toBe(false); });
});

describe('repetidos', () => {
  it('junta el mismo café escrito distinto', () => {
    expect(mismo(c({ nombre: 'Bistró Villa Adelina' }), c({ nombre: 'Villa Adelina Café Bistro', lat: 31.8668 }))).toBe(true);
    expect(mismo(c({ nombre: 'Esencia De Cafe', dir: 'Calz. Cortez 2025' }), c({ nombre: 'Esencia de Café', dir: 'Prolongación Calzada Cortez 2025', lat: 31.878 }))).toBe(true);
  });
  it('no junta sucursales', () => { expect(mismo(c({ nombre: 'Starbucks', dir: 'Blvd Costero 678' }), c({ nombre: 'Starbucks', dir: 'Pedro Loyola 612', lat: 31.8196 }))).toBe(false); expect(mismo(c({ nombre: 'La Taza' }), c({ nombre: 'Zu Taza', lat: 31.8669 }))).toBe(false); });
  it('se queda la ficha confiable y completa lo que falta', () => { const [x, ...mas] = juntar([c({ id: 'b', seguro: 0.4, tel: '646' }), c({ id: 'a' })]); expect(mas).toEqual([]); expect(x).toMatchObject({ id: 'a', tel: '646' }); });
});

describe('de una versión a otra', () => {
  it('conserva el id aunque Overture lo cambie', () => expect(continuar([c({ id: 'viejo', desde: '2026-01-01' })], [c({ id: 'otro' })], '2026-12-26')).toMatchObject([{ id: 'viejo', desde: '2026-01-01' }]));
  it('marca el que desaparece sin borrarlo, y lo revive si vuelve', () => {
    const uno = continuar([c({ desde: '2026-01-01' })], [], '2026-12-26'); expect(uno).toMatchObject([{ id: 'a', fuera: '2026-12-26' }]);
    expect(continuar(uno, [c({})], '2027-01-02')[0].fuera).toBeUndefined();
  });
});

it('lee una ficha de Overture', () => expect(leer({ id: 'x', lat: 31.8656001, lon: -116.6283, names: { primary: 'CafÉ De Laura' }, socials: ['https://www.facebook.com/121894594241061'], websites: ['https://www.instagram.com/breve.cafe/?hl=es', 'breve.cafe'], confidence: 0.991 })).toMatchObject({ nombre: 'Café De Laura', fb: '121894594241061', ig: 'breve.cafe', web: 'https://breve.cafe', seguro: 0.99 }));
it('ubica la zona', () => { expect(zona({ lat: 32.0664, lon: -116.6016 })).toBe('Valle de Guadalupe'); expect(zona({ lat: 31.8679, lon: -116.6228 })).toBe('Centro'); expect(zona({ lat: 31.721, lon: -116.5725 })).toBe('Maneadero'); });
