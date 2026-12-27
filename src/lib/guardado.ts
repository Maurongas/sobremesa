/** Todo vive en el teléfono: los datos en un solo documento y las fotos aparte, en IndexedDB. */
import { openDB } from 'idb';
import { useEffect, useMemo, useState } from 'react';
import { create } from 'zustand';
import { hoy, seVe, traerLista, type Cafe, type Lista } from './datos';
import { buscarAqui, losQueFaltan } from './mapas';
import { adoptar } from './lista';
import type { Compartido, Tapa } from './enlace';
import type { Ave } from './aves';
import { MAS, MENOS, type Estampa, type Punto, type Visita } from './rubrica';

const base = openDB('sobremesa', 1, { upgrade(db) { db.createObjectStore('hoja'); db.createObjectStore('fotos'); } });

export interface Guardado { visitas: Visita[]; quiero: string[]; ocultos: Record<string, 'cerro' | 'no'>; mios: Cafe[]; puntos: (Punto & { tipo: 'mas' | 'menos' })[]; nombre: string; tapa: Tapa; amigos: Compartido[]; sonido: boolean; primera: string; respaldado: number;
  estampas: Estampa[]; /** Hay foto de perfil, guardada como «yo». */ cara: number; frase: string; ave: Ave; look: Look; hallados: Cafe[]; mirado: number; novedades: Novedades; igs: Record<string, string>; /** Estaban en duda y alguien dijo que sí siguen abiertos. */ confirmados: string[]; /** Los que ya pasaron en la baraja. */ pasados: string[] }
/** Cómo salen las historias: con qué papel ('' es el de cada diseño), qué ave y si llevan estampas y foto. */
export interface Look { color: string; ave: Ave | ''; estampas: boolean; foto: boolean }
export interface Novedades { nuevos: string[]; cerraron: string[] }
const NADA: Guardado = { visitas: [], quiero: [], ocultos: {}, mios: [], puntos: [], nombre: '', tapa: { color: 'azul', figura: 'taza' }, amigos: [], sonido: true, primera: '', respaldado: 0,
  estampas: [], cara: 0, frase: '', ave: 'pelicano', look: { color: '', ave: 'pelicano', estampas: true, foto: true }, hallados: [], mirado: 0, novedades: { nuevos: [], cerraron: [] }, igs: {}, confirmados: [], pasados: [] };

export interface Estado extends Guardado {
  listo: boolean; buscando: boolean; lista?: Lista; falla?: string; aqui?: { lat: number; lon: number };
  abrir: () => Promise<void>; actualizar: (aFondo?: boolean) => Promise<Novedades>; poner: (p: Partial<Guardado>) => void; ubicar: () => Promise<boolean>;
  visitar: (v: Visita, foto?: Blob | null) => Promise<void>; borrar: (id: string) => Promise<void>; querer: (id: string) => void; ocultar: (id: string, por?: 'cerro' | 'no') => void;
}

const CLAVES = Object.keys(NADA) as (keyof Guardado)[], foto = (e: Estado) => Object.fromEntries(CLAVES.map((k) => [k, e[k]])) as unknown as Guardado;

export const useApp = create<Estado>((set, get) => ({
  ...NADA, listo: false, buscando: false,
  abrir: async () => {
    const db = await base, [g, l] = await Promise.all([db.get('hoja', 'todo') as Promise<Guardado | undefined>, db.get('hoja', 'lista') as Promise<Lista | undefined>]);
    set({ ...NADA, ...g, lista: l, listo: true }); await get().actualizar(Date.now() - (g?.mirado ?? 0) > 20 * 36e5).catch(() => {}); void navigator.storage?.persist?.();
  },
  /** Baja la lista de hoy y, en el iPhone, pregunta en ese momento a los mapas qué cafés hay. Regresa lo que cambió. */
  actualizar: async (aFondo = true) => {
    const nada: Novedades = { nuevos: [], cerraron: [] }; if (get().buscando) return nada; set({ buscando: true }); const antes = get().lista?.cafes;
    try {
      const lista = await traerLista(); set({ lista, falla: undefined, ...adoptar(foto(get()), lista.cafes) }); if (!get().primera) get().poner({ primera: lista.revisado }); await (await base).put('hoja', lista, 'lista');
      const eran = new Map(antes?.map((c) => [c.id, c])), cambio: Novedades = antes ? { nuevos: lista.cafes.filter((c) => seVe(c) && !eran.has(c.id)).map((c) => c.id), cerraron: lista.cafes.filter((c) => c.cerro && eran.has(c.id) && !eran.get(c.id)!.fuera).map((c) => c.id) } : nada;
      if (aFondo) {
        const e = get(), sitios = await buscarAqui().catch(() => undefined);
        if (sitios) { const primera = !e.hallados.length, l = losQueFaltan(sitios, [...lista.cafes, ...e.mios, ...e.hallados]).map((s) => ({ ...s, desde: hoy(), ...(primera && { duda: true }) })); if (l.length) set({ hallados: [...e.hallados, ...l] }); if (!primera) cambio.nuevos.push(...l.map((c) => c.id)); }
        set({ mirado: Date.now() });
      }
      const n = get().novedades, juntos: Novedades = { nuevos: [...new Set([...cambio.nuevos, ...n.nuevos])], cerraron: [...new Set([...cambio.cerraron, ...n.cerraron])] }; if (cambio.nuevos.length || cambio.cerraron.length) set({ novedades: juntos }); return juntos;
    } catch { set({ falla: get().lista ? undefined : 'No se pudo bajar la lista de cafés. Revisa tu internet y vuelve a intentar.' }); throw new Error('sin lista'); } finally { set({ buscando: false }); }
  },
  poner: (p) => set(p),
  ubicar: () => new Promise((ok) => { if (!navigator.geolocation) return ok(false); navigator.geolocation.getCurrentPosition((p) => { set({ aqui: { lat: p.coords.latitude, lon: p.coords.longitude } }); ok(true); }, () => ok(false), { enableHighAccuracy: true, timeout: 9000, maximumAge: 60000 }); }),
  visitar: async (v, f) => {
    if (f !== undefined) { const db = await base; if (f) await db.put('fotos', f, v.id); else await db.delete('fotos', v.id); soltar(v.id); }
    const e = get(); set({ visitas: [v, ...e.visitas.filter((x) => x.id !== v.id)].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creada - a.creada), quiero: e.quiero.filter((q) => q !== v.cafe) });
  },
  borrar: async (id) => { await (await base).delete('fotos', id); soltar(id); set({ visitas: get().visitas.filter((v) => v.id !== id) }); },
  querer: (id) => { const q = get().quiero; set({ quiero: q.includes(id) ? q.filter((x) => x !== id) : [id, ...q] }); },
  ocultar: (id, por) => { const o = { ...get().ocultos }; if (por) o[id] = por; else delete o[id]; set({ ocultos: o }); },
}));

let turno: Promise<unknown> = Promise.resolve();
useApp.subscribe((e, antes) => { if (!e.listo || !antes.listo || CLAVES.every((k) => e[k] === antes[k])) return; const g = foto(e); turno = turno.then(async () => (await base).put('hoja', g, 'todo')).catch(() => {}); });

/** Las fotos se leen una vez y se quedan a la mano. */
const urls = new Map<string, Promise<string | undefined>>(), oyen = new Set<() => void>();
const soltar = (id: string) => { void urls.get(id)?.then((u) => u && URL.revokeObjectURL(u)); urls.delete(id); oyen.forEach((f) => f()); };
export const leerFoto = async (id: string) => (await base).get('fotos', id) as Promise<Blob | undefined>;
const urlDe = (id: string) => { if (!urls.has(id)) urls.set(id, leerFoto(id).then((b) => (b ? URL.createObjectURL(b) : undefined))); return urls.get(id)!; };
export const useFoto = (id?: string) => {
  const [u, pon] = useState<string>(); useEffect(() => { if (!id) return pon(undefined); let vivo = true; const f = () => void urlDe(id).then((x) => vivo && pon(x)); f(); oyen.add(f); return () => { vivo = false; oyen.delete(f); }; }, [id]); return u;
};

/** Achica lo que sale de la cámara: 1600 px bastan y caben miles. */
export const achicar = async (f: Blob, max = 1600) => { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d')!.drawImage(b, 0, 0, c.width, c.height); b.close(); return new Promise<Blob>((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('foto'))), 'image/jpeg', 0.84)); };

const a64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b); });
export const respaldar = async () => { const db = await base, fotos: Record<string, string> = {}; for (const k of await db.getAllKeys('fotos')) fotos[String(k)] = await a64(await db.get('fotos', k)); return new Blob([JSON.stringify({ app: 'sobremesa', v: 1, todo: foto(useApp.getState()), fotos })], { type: 'application/json' }); };
export const recuperar = async (f: Blob) => {
  const j = JSON.parse(await f.text()); if (j?.app !== 'sobremesa' || !Array.isArray(j.todo?.visitas)) throw new Error('Ese archivo no es un respaldo de Sobremesa');
  const db = await base; for (const [k, v] of Object.entries(j.fotos ?? {})) if (String(v).startsWith('data:image/')) await db.put('fotos', await (await fetch(v as string)).blob(), k);
  urls.clear(); useApp.setState({ ...NADA, ...Object.fromEntries(CLAVES.filter((k) => k in j.todo).map((k) => [k, j.todo[k]])) }); oyen.forEach((x) => x());
};

/** Todos los que se conocen: los de la lista, los que encontró el iPhone y los que alguien agregó. */
export const juntarCafes = (e: Pick<Estado, 'lista' | 'mios' | 'hallados' | 'igs'>) => { const l = [...(e.lista?.cafes ?? []), ...e.hallados, ...e.mios]; return Object.keys(e.igs).length ? l.map((c) => (e.igs[c.id] ? { ...c, ig: e.igs[c.id] } : c)) : l; };
export const useCafes = () => { const lista = useApp((e) => e.lista), mios = useApp((e) => e.mios), hallados = useApp((e) => e.hallados), igs = useApp((e) => e.igs); return useMemo(() => juntarCafes({ lista, mios, hallados, igs }), [lista, mios, hallados, igs]); };
export const ponerFoto = async (clave: string, b?: Blob) => { const db = await base; if (b) await db.put('fotos', b, clave); else await db.delete('fotos', clave); soltar(clave); };
export const todosPuntos = (e: Pick<Guardado, 'puntos'>, tipo: 'mas' | 'menos'): Punto[] => [...(tipo === 'mas' ? MAS : MENOS), ...e.puntos.filter((p) => p.tipo === tipo)];
