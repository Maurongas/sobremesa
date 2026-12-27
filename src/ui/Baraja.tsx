/** Para meter los que ya conocemos sin escribir: se pasan como cartas y a los conocidos se les ponen sus estrellas. */
import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { metros, type Cafe } from '../lib/datos';
import { COLOR, estrella, semilla } from '../lib/figuras';
import { useApp } from '../lib/guardado';
import { useIr } from '../lib/ir';
import { nivel, papel, pegar } from '../lib/sonido';
import { RESORTE } from '../lib/vuelo';
import { peso, useVivos } from './Cafes';
import { Foto } from './Foto';
import { Cartel, Carton, Sub } from './Papel';

type Va = 'no' | 'si' | 'quiero';
function Carta({ c, atras, soltar, fija }: { c: Cafe; atras: number; soltar: (v: Va) => void; fija: boolean }) {
  const x = useMotionValue(0), y = useMotionValue(0), gira = useTransform(x, [-220, 220], [-14, 14]), si = useTransform(x, [30, 110], [0, 1]), no = useTransform(x, [-110, -30], [1, 0]), quiero = useTransform(y, [-120, -40], [1, 0]);
  return <motion.div className="carta" style={{ x, y, rotate: gira, zIndex: 9 - atras }} drag={!atras && !fija} dragSnapToOrigin dragElastic={0.9} dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1 - atras * 0.05, translateY: atras * 16, opacity: atras > 2 ? 0 : 1 }} transition={RESORTE} variants={{ sale: (v: Va) => ({ x: v === 'no' ? -520 : v === 'si' ? 520 : 0, y: v === 'quiero' ? -700 : 40, opacity: 0, transition: { duration: 0.28, ease: [0.4, 0, 1, 1] } }) }} exit="sale"
    onDragEnd={(_, i) => { const lado = i.offset.x + i.velocity.x * 0.18; if (i.offset.y + i.velocity.y * 0.15 < -150 && Math.abs(lado) < 130) soltar('quiero'); else if (lado > 110) soltar('si'); else if (lado < -110) soltar('no'); }}>
    <Foto cafe={c} px={720} color prisa letrero /><Sub className="grande">{c.nombre}</Sub><small>{c.dir ? `${c.dir}, ${c.zona}` : c.zona}</small>
    {!atras && <><motion.b className="dijo si" style={{ opacity: si }}>Ya fuimos</motion.b><motion.b className="dijo no" style={{ opacity: no }}>No</motion.b><motion.b className="dijo quiero" style={{ opacity: quiero }}>Queremos ir</motion.b></>}
  </motion.div>;
}

export function Baraja() {
  const { vivos, resumen } = useVivos(), { aqui, pasados, poner, quiero, querer, visitar } = useApp(), { cerrar, abrir, avisar } = useIr(), [van, ponVan] = useState(0), [cuantas, ponCuantas] = useState<Cafe>(), [marca, ponMarca] = useState(0), salio = useRef<Va>('no');
  // El orden se fija al abrir, para que las cartas no se revuelvan solas a medio camino.
  const mazo = useMemo(() => vivos.filter((c) => !resumen.has(c.id) && !pasados.includes(c.id)).sort((a, b) => (aqui && a.lat && b.lat ? metros(aqui, a) - metros(aqui, b) : peso(b) - peso(a) || semilla(a.id) - semilla(b.id))), []), [i, ponI] = useState(0), c = cuantas ?? mazo[i];
  const sigue = (id: string) => { poner({ pasados: [...new Set([...useApp.getState().pasados, id])] }); ponI((n) => n + 1); };
  const soltar = (v: Va) => { const k = mazo[i]; if (!k || cuantas) return; salio.current = v; if (v === 'si') { pegar(2); ponMarca(0); return ponCuantas(k); } papel(); if (v === 'quiero' && !quiero.includes(k.id)) querer(k.id); sigue(k.id); };
  const poner5 = (n: number) => { if (!cuantas) return; ponMarca(n); nivel(Math.round(n)); void visitar({ id: crypto.randomUUID(), cafe: cuantas.id, fecha: '', notas: { cafe: null, atencion: null, lugar: null, precio: null }, mas: [], menos: [], creada: Date.now(), directa: n * 20 }).catch(() => avisar('No se pudo guardar. Libera espacio en tu iPhone.')); const id = cuantas.id; setTimeout(() => { pegar(n); ponCuantas(undefined); ponVan((x) => x + 1); sigue(id); }, 420); };
  if (!c) return <div className="baraja"><Cartel color={COLOR.verde}>{mazo.length ? 'Eran todos' : 'No falta ninguno'}</Cartel><div className="vacio"><p>{van ? `Entraron ${van}. Cuando quieras los calificamos con calma.` : 'Ya pasaste por todos los de la lista.'}</p><button className="boton" onClick={() => { cerrar(); useIr.getState().a('registro'); }}>Ver el registro</button>{pasados.length > 0 && <button className="enlace" onClick={() => { poner({ pasados: [] }); cerrar(); abrir({ t: 'baraja' }); }}>Volver a pasarlos</button>}</div></div>;
  return <div className="baraja"><Cartel color={cuantas ? COLOR.verde : COLOR.azul}>{cuantas ? '¿Qué tal estuvo?' : '¿Ya fuimos?'}</Cartel>
    <div className="mazo"><AnimatePresence custom={salio.current}>{mazo.slice(i, i + 3).map((k, n) => <Carta key={k.id} c={k} atras={n} soltar={soltar} fija={!!cuantas} />)}</AnimatePresence></div>
    {cuantas ? <div className="mandos estrellitas"><div role="group" aria-label={`Estrellas para ${cuantas.nombre}`}>{[1, 2, 3, 4, 5].map((n) => <button key={n} aria-label={`${n} de 5`} onClick={() => poner5(n)}><svg viewBox="-106 -106 212 212" aria-hidden="true"><defs><Carton id={`b${n}`} /></defs><path d={estrella(n + 3)} fill={n <= marca ? `url(#b${n})` : 'none'} stroke={n <= marca ? '#7a5630' : '#0b0b0c'} strokeWidth="7" strokeDasharray={n <= marca ? undefined : '17 13'} strokeLinejoin="round" /></svg></button>)}</div><button className="enlace" onClick={() => { const id = cuantas.id; sigue(id); ponCuantas(undefined); abrir({ t: 'calificar', id }); }}>Calificarlo completo</button></div>
      : <div className="mandos"><button className="tomar" onClick={() => soltar('no')}>No</button><button className="tomar azul" onClick={() => soltar('quiero')}>Queremos ir</button><button className="tomar verde" onClick={() => soltar('si')}>Ya fuimos</button></div>}
    <p className="de" aria-live="polite">{van ? `Van ${van}. ` : ''}Quedan {mazo.length - i}.</p></div>;
}
