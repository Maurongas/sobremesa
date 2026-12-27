import { App as Nativa } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { AnimatePresence, motion, MotionConfig, useDragControls } from 'motion/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useApp } from './lib/guardado';
import { cafeDeHoy } from './lib/datos';
import { useIr, type Hoja, type Pestana } from './lib/ir';
import { RESORTE } from './lib/vuelo';
import { estrella } from './lib/figuras';
import { Baraja } from './ui/Baraja';
import { Cafes, Llegaron } from './ui/Cafes';
import { Calificar } from './ui/Calificar';
import { Taller } from './ui/Estampas';
import { Ficha } from './ui/Ficha';
import { Compartir } from './ui/Compartir';
import { Agregar, Ajustes, Azar, Pegar } from './ui/Hojas';
import { Carton, useFoco } from './ui/Papel';
import { Amigo, Compartida, Perfil } from './ui/Perfil';
import { Registro } from './ui/Registro';
const Mapa = lazy(() => import('./ui/Mapa'));

const TITULOS: Record<Hoja['t'], string> = { cafe: 'Café', calificar: 'Calificar', agregar: 'Agregar un café', ajustes: 'Ajustes', amigo: 'Amigo', azar: 'A cuál vamos', pegar: 'Pegar una lista', compartir: 'Compartir', baraja: 'Cuáles conocemos', estampa: 'Estampa', novedades: 'Novedades' };
function Abierta({ h, tapada }: { h: Hoja & { vuela?: boolean }; tapada: boolean }) {
  const cerrar = useIr((s) => s.cerrar), foco = useFoco(), jala = useDragControls();
  return <motion.div ref={foco} className={`hoja de-${h.t}`} role="dialog" aria-modal="true" aria-label={TITULOS[h.t]} tabIndex={-1} inert={tapada} initial={h.vuela ? { opacity: 0, y: 0 } : { y: '100%', opacity: 1 }} animate={{ y: 0, opacity: 1 }} exit={h.vuela ? { opacity: 0, transition: { duration: 0.24, delay: 0.08 } } : { y: '100%', transition: { duration: 0.3, ease: [0.32, 0.72, 0, 1] } }} transition={{ y: { type: 'spring', stiffness: 380, damping: 40 }, opacity: { duration: 0.18 } }} drag="y" dragListener={false} dragControls={jala} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.9 }} onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) cerrar(); }}>
    <div className="tope" onPointerDown={(e) => { if (!(e.target as Element).closest('button')) jala.start(e); }}><button className="boton chico" onClick={cerrar}>Cerrar</button></div>
    <div className="dentro">{h.t === 'cafe' ? <Ficha id={h.id} /> : h.t === 'calificar' ? <Calificar id={h.id} visita={h.visita} cero={h.cero} cola={h.cola} /> : h.t === 'agregar' ? <Agregar nombre={h.nombre} /> : h.t === 'ajustes' ? <Ajustes /> : h.t === 'amigo' ? <Amigo i={h.i} /> : h.t === 'azar' ? <Azar ids={h.ids} /> : h.t === 'pegar' ? <Pegar /> : h.t === 'baraja' ? <Baraja /> : h.t === 'estampa' ? <Taller id={h.id} hecha={h.hecha} /> : h.t === 'novedades' ? <Llegaron nuevos={h.nuevos} cerraron={h.cerraron} /> : <Compartir visita={h.visita} />}</div>
  </motion.div>;
}

const ICONOS: Record<Pestana, string> = { cafes: 'M4 4h7v7H4zM13.5 4h6.500v7h-6.500zM4 13.500h7V20H4zM13.500 13.500H20V20h-6.500z', mapa: 'M9 4 3.500 6.200V20L9 17.700l6 2.300 5.500-2.300V4L15 6.300zM9 4v13.700M15 6.300V20', registro: 'M5 3.500h14v17H5zM8.500 8h7M8.500 12h7M8.500 16h4', perfil: 'M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 20.500c.6-4.200 3.800-6 8-6s7.400 1.800 8 6' };
const Pestanas = () => {
  const { pestana, a, abrir } = useIr(), una = (p: Pestana, t: string) => <button aria-current={pestana === p ? 'page' : undefined} onClick={() => a(p)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONOS[p]} /></svg><span>{t}</span>{pestana === p && <motion.i layoutId="aqui" transition={RESORTE} />}</button>;
  return <nav className="pestanas" aria-label="Secciones">{una('cafes', 'Cafés')}{una('mapa', 'Mapa')}<button className="calificar" onClick={() => abrir({ t: 'calificar' })}><svg viewBox="-112 -112 224 224" aria-hidden="true"><defs><Carton id="cb" /></defs><path d={estrella(6)} fill="url(#cb)" stroke="#7a5630" strokeWidth="2.500" /><path d="M-26 -2H30M2 -30V26" stroke="#0b0b0c" strokeWidth="13" strokeLinecap="round" fill="none" /></svg><span>Calificar</span></button>{una('registro', 'Registro')}{una('perfil', 'Perfil')}</nav>;
};

const codigoEn = () => location.hash.match(/#v=([\w-]+)/)?.[1];
export function App() {
  const listo = useApp((e) => e.listo), { pestana, hojas, aviso } = useIr(), [codigo, pon] = useState(codigoEn);
  useEffect(() => { const f = () => pon(codigoEn()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (!listo) return; const va = (u?: string) => { const q = u?.match(/(?:sobremesa:\/\/|#)(hoy|registrar)/)?.[1]; if (!q) return; const { abrir, hojas } = useIr.getState(), c = q === 'hoy' && cafeDeHoy(useApp.getState().lista?.cafes ?? []); if (hojas.at(-1)?.t === 'calificar') return; if (c) abrir({ t: 'cafe', id: c.id }); else abrir({ t: 'calificar' }); };
    if (!Capacitor.isNativePlatform()) { va(location.hash); if (location.hash && !codigoEn()) history.replaceState(null, '', location.pathname); return; } void Nativa.getLaunchUrl().then((l) => va(l?.url)); const o = Nativa.addListener('appUrlOpen', (e) => va(e.url)); return () => void o.then((x) => x.remove()); }, [listo]);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && useIr.getState().hojas.length) useIr.getState().cerrar(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  if (!listo) return null; if (codigo) return <Compartida codigo={codigo} salir={() => { history.replaceState(null, '', location.pathname); pon(undefined); }} />;
  return <MotionConfig reducedMotion="user"><motion.div className="fondo" inert={hojas.length > 0} initial={false} animate={hojas.some((h) => !h.vuela) ? { scale: 0.94, opacity: 0.35 } : { scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 40 }}><main className="contenido">{pestana === 'cafes' ? <Cafes /> : pestana === 'mapa' ? <Suspense fallback={<div className="pantalla mapa"><p className="cargando">Dibujando el mapa…</p></div>}><Mapa /></Suspense> : pestana === 'registro' ? <Registro /> : <Perfil />}</main><Pestanas /></motion.div>
    <AnimatePresence>{hojas.map((h, i) => <Abierta key={h.k} h={h} tapada={i < hojas.length - 1} />)}</AnimatePresence>
    <div className="avisos" role="status">{aviso && <span className="sub"><span>{aviso}</span></span>}</div></MotionConfig>;
}
