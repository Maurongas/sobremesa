import { create } from 'zustand';
import { origen } from './vuelo';
export type Pestana = 'cafes' | 'mapa' | 'registro' | 'perfil';
export type Hoja = { t: 'cafe'; id: string } | { t: 'calificar'; id?: string; visita?: string; cero?: boolean; cola?: string[] } | { t: 'agregar'; nombre?: string } | { t: 'ajustes' } | { t: 'amigo'; i: number } | { t: 'azar'; ids: string[] } | { t: 'pegar' } | { t: 'baraja' } | { t: 'estampa'; id?: string; hecha?: (id: string) => void } | { t: 'novedades'; nuevos: string[]; cerraron: string[] } | { t: 'compartir'; visita?: string };
interface Ir { pestana: Pestana; hojas: (Hoja & { k: number; vuela?: boolean })[]; aviso?: string; a: (p: Pestana) => void; abrir: (h: Hoja) => void; cambiar: (h: Hoja) => void; cerrar: () => void; avisar: (t: string) => void }
let k = 0, reloj = 0;
export const useIr = create<Ir>((set, get) => ({
  pestana: 'cafes', hojas: [], a: (pestana) => { if (get().pestana === pestana) document.querySelector('.pantalla')?.scrollTo({ top: 0, behavior: 'smooth' }); set({ pestana }); },
  abrir: (h) => set({ hojas: [...get().hojas, { ...h, k: ++k, vuela: h.t === 'cafe' && !!origen(h.id) }] }), cambiar: (h) => set({ hojas: [...get().hojas.slice(0, -1), { ...h, k: ++k }] }), cerrar: () => set({ hojas: get().hojas.slice(0, -1) }),
  avisar: (aviso) => { set({ aviso }); clearTimeout(reloj); reloj = window.setTimeout(() => set({ aviso: undefined }), 3200); },
}));
