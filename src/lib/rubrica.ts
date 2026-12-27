/** La rúbrica: cuatro preguntas de peso distinto, puntos extra, lo que resta y la excepción del día raro.
 *  Cada nivel describe algo que se puede ver o probar, para que dos personas en la misma mesa sirvan parecido. */
export type Nota = 1 | 2 | 3 | 4 | 5;
export type Clave = 'cafe' | 'atencion' | 'lugar' | 'precio';
export type Notas = Record<Clave, Nota | null>;

export interface Criterio { clave: Clave; nombre: string; pregunta: string; peso: number; color: string; noAplica: string; niveles: readonly [string, string][] }
export const CRITERIOS: readonly Criterio[] = [
  { clave: 'cafe', nombre: 'Café', pregunta: '¿Qué tal el café?', peso: 40, color: 'azul', noAplica: 'No pedí café', niveles: [
    ['Lo dejé a medias', 'Quemado, aguado o frío.'], ['Se deja tomar', 'Sin defectos graves, pero no sabe a mucho.'], ['Bien hecho', 'Buena temperatura y buen sabor.'], ['Pediría otro', 'Se le notan sabores y está bien balanceado.'], ['Vuelvo solo por él', 'De los mejores que he probado.']] },
  { clave: 'atencion', nombre: 'Atención', pregunta: '¿Cómo te atendieron?', peso: 25, color: 'rojo', noAplica: 'No aplica', niveles: [
    ['Mal', 'Me ignoraron o fueron groseros.'], ['Sin ganas', 'Me cobraron, me sirvieron y ya.'], ['Amables', 'Saludaron y el pedido llegó bien.'], ['Atentos', 'Explicaron o recomendaron sin prisa.'], ['Como en casa', 'Resolvieron algo antes de que lo pidiera.']] },
  { clave: 'lugar', nombre: 'Lugar', pregunta: '¿Cómo es el lugar?', peso: 25, color: 'verde', noAplica: 'Fue para llevar', niveles: [
    ['No me quedaría', 'Sucio, incómodo o sin dónde sentarse.'], ['De pasada', 'Aguanta un rato, no más.'], ['Cómodo', 'Limpio, con lugar y buena temperatura.'], ['Para platicar', 'Buena luz, ruido tranquilo; me quedo una hora.'], ['Toda la tarde', 'Bonito, cómodo y con algo que solo hay ahí.']] },
  { clave: 'precio', nombre: 'Precio', pregunta: '¿Valió lo que costó?', peso: 10, color: 'ocre', noAplica: 'Me invitaron', niveles: [
    ['Carísimo', 'Pagué mucho más de lo que valía.'], ['Algo caro', 'Por ese precio esperaba más.'], ['Justo', 'Cuesta lo que vale.'], ['Buen precio', 'Salí contento con la cuenta.'], ['Una ganga', 'Vale más de lo que cobran.']] },
];

export interface Punto { id: string; texto: string }
export const MAS: readonly Punto[] = [
  { id: 'tuesta', texto: 'Tuestan su café' }, { id: 'metodos', texto: 'Métodos a elegir' }, { id: 'origen', texto: 'Dicen de dónde es el grano' }, { id: 'pan', texto: 'Muy buen pan o postre' },
  { id: 'taza', texto: 'Sirven en taza de verdad' }, { id: 'vegetal', texto: 'Leche vegetal sin cobrar extra' }, { id: 'agua', texto: 'Agua de cortesía' }, { id: 'wifi', texto: 'Wifi y enchufes' },
  { id: 'vista', texto: 'Terraza o buena vista' }, { id: 'perros', texto: 'Aceptan perros' }, { id: 'carro', texto: 'Fácil estacionarse' }, { id: 'musica', texto: 'Buena música' },
];
export const MENOS: readonly Punto[] = [
  { id: 'tarde', texto: 'Más de 15 min de espera' }, { id: 'error', texto: 'Se equivocaron en el pedido' }, { id: 'bano', texto: 'Baño sucio o cerrado' }, { id: 'tarjeta', texto: 'No aceptan tarjeta' }, { id: 'ruido', texto: 'No se puede platicar del ruido' },
];
export const RARO = ['Estaba llenísimo', 'Acababan de abrir', 'Se les descompuso algo', 'Yo traía prisa'];
export const VALE_MAS = 2, VALE_MENOS = 3, TOPE_MAS = 10, TOPE_MENOS = 12;

export interface Cuenta { partes: { clave: Clave; nota: Nota | null; puntos: number; de: number }[]; base: number; mas: number; menos: number; total: number }

/** De 0 a 100, y hasta 110 con los extras. Lo que no aplica reparte su peso entre los demás. */
export const contar = (notas: Notas, mas: number, menos: number): Cuenta => {
  const van = CRITERIOS.filter((c) => notas[c.clave] != null), pesos = van.reduce((s, c) => s + c.peso, 0) || 1, exacto = (c: Criterio) => ((c.peso / pesos) * 100 * notas[c.clave]!) / 5;
  const base = Math.round(van.reduce((s, c) => s + exacto(c), 0)), suelo = new Map(van.map((c) => [c.clave, Math.floor(exacto(c) + 1e-9)]));
  // Los puntos que se ven por pregunta siempre suman la base, aunque haya decimales.
  const falta = base - [...suelo.values()].reduce((a, b) => a + b, 0);
  for (const c of [...van].sort((a, b) => (exacto(b) % 1) - (exacto(a) % 1)).slice(0, Math.max(0, falta))) suelo.set(c.clave, suelo.get(c.clave)! + 1);
  const m = Math.min(TOPE_MAS, mas * VALE_MAS), n = Math.min(TOPE_MENOS, menos * VALE_MENOS);
  return { partes: CRITERIOS.map((c) => ({ clave: c.clave, nota: notas[c.clave], puntos: suelo.get(c.clave) ?? 0, de: notas[c.clave] == null ? 0 : Math.round((c.peso / pesos) * 100) })), base, mas: m, menos: n, total: Math.max(0, base + m - n) };
};

/** De la cuenta a las estrellas: 20 puntos cada una. Los extras pueden pasar de cinco, y eso se gana una estrellita aparte. */
export const estrellas = (t: number) => Math.min(5, Math.round(t / 2) / 10);
export const decir = (t: number) => (t > 100 ? 'Fuera de serie' : t >= 90 ? 'De los mejores' : t >= 75 ? 'Para repetir' : t >= 60 ? 'Cumple' : t >= 40 ? 'Regular' : 'No vuelvo');

export interface Visita { id: string; cafe: string; fecha: string; notas: Notas; mas: string[]; menos: string[]; raro?: string; nota?: string; foto?: boolean; creada: number;
  /** Las estampas que cada quien inventa. Dicen algo, no mueven las estrellas. */
  estampas?: string[];
  /** Viene de una lista de antes: solo trae sus estrellas, de 0 a 100, hasta que alguien la pase por la rúbrica. */
  directa?: number }
export const totalDe = (v: Visita) => v.directa ?? contar(v.notas, v.mas.length, v.menos.length).total;
/** Las estrellas mientras el dedo se mueve: el promedio con pesos de lo contestado hasta ahora. */
export const alVuelo = (notas: Notas, clave?: Clave, nivel = 0) => { let s = 0, p = 0; for (const c of CRITERIOS) { const n = c.clave === clave ? nivel : notas[c.clave]; if (n) { s += n * c.peso; p += c.peso; } } return p ? s / p : 0; };

/** Una estampa es de quien la hace: un dibujo con el dedo, un emoji o puras palabras, y lo que quiere decir. */
export interface Estampa { id: string; texto: string; signo?: string; trazo?: string; color: string }

export interface Resumen { estampas: string[]; total: number; veces: number; cuentan: number; ultima: string; notas: Partial<Record<Clave, number>> }
/** Lo que vale un café: el promedio de sus visitas normales. Las de un día raro se guardan, pero solo cuentan si no hay otra. */
export const resumir = (visitas: Visita[]): Resumen | undefined => {
  if (!visitas.length) return; const normales = visitas.filter((v) => !v.raro), hay = normales.length ? normales : visitas, medidas = hay.filter((v) => v.directa == null), usa = medidas.length ? medidas : hay, prom = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length, notas: Resumen['notas'] = {};
  for (const { clave } of CRITERIOS) { const n = usa.map((v) => v.notas[clave]).filter((x) => x != null); if (n.length) notas[clave] = prom(n); }
  return { total: Math.round(prom(usa.map(totalDe))), veces: visitas.length, cuentan: normales.length, ultima: visitas.map((v) => v.fecha).sort().at(-1)!, notas, estampas: [...new Set(visitas.flatMap((v) => v.estampas ?? []))] };
};
