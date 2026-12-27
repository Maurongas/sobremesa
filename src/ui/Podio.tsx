/** Los tres primeros en grande y los demás en renglones: así se ve el registro propio y el de alguien más. */
import type { ReactNode } from 'react';
import type { Cafe } from '../lib/datos';
import { semilla } from '../lib/figuras';
import { estrellas, type Estampa } from '../lib/rubrica';
import { Pegadas } from './Estampas';
import { Foto } from './Foto';
import { Estrellas, Sub } from './Papel';

export interface Puesto { c: Cafe; total: number; estampas: string[] }
export const Podio = ({ l, abrir, de }: { l: Puesto[]; abrir: (c: Cafe) => void; de?: Estampa[] }) => <ol className={`podio de${l.length}`}>{l.map(({ c, total, estampas }, i) => <li key={c.id} data-cafe={c.id}><button onClick={() => abrir(c)} aria-label={`Lugar ${i + 1}: ${c.nombre}, ${estrellas(total)} de 5 estrellas`}><Foto cafe={c} px={i ? 360 : 720} color prisa letrero /><b aria-hidden="true">{i + 1}</b><Pegadas ids={estampas.slice(0, i ? 2 : 4)} talla={i ? 36 : 52} de={de} /><span className="al"><Sub className={i ? '' : 'grande'}>{c.nombre}</Sub><Estrellas valor={estrellas(total)} talla={i ? 20 : 32} semilla={semilla(c.id) % 50} extra={total > 100} /></span></button></li>)}</ol>;
export const Renglon = ({ n, p, abrir, de, junto }: { n: number; p: Puesto; abrir: (c: Cafe) => void; de?: Estampa[]; junto?: ReactNode }) => <><button onClick={() => abrir(p.c)}><b>{n}</b><Foto cafe={p.c} px={160} color /><span className="quien"><strong>{p.c.nombre}</strong><span className="fila"><Estrellas valor={estrellas(p.total)} talla={19} semilla={semilla(p.c.id) % 50} extra={p.total > 100} /><em>{estrellas(p.total).toFixed(1)}</em></span></span><Pegadas ids={p.estampas.slice(0, 3)} talla={34} de={de} /></button>{junto}</>;
