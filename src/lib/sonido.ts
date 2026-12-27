/** Plumón, papel y pegamento. Todo se calcula al momento; el modo silencio del iPhone lo apaga. */
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useApp } from './guardado';
/** En la app del iPhone también se siente en la mano. En Safari no hay forma. */
const toque = (style: ImpactStyle) => { if (Capacitor.isNativePlatform()) void Haptics.impact({ style }).catch(() => {}); };
let c: AudioContext | undefined, ruido: AudioBuffer | undefined, pluma: { g: GainNode; f: BiquadFilterNode } | undefined;
const va = () => { if (!useApp.getState().sonido) return; try { c ??= new AudioContext(); if (c.state === 'suspended') void c.resume(); if (!ruido) { ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return c; } catch { return; } };
const soplo = (a: AudioContext, t: number, tipo: BiquadFilterType, hz: number, q: number, vol: number, dura: number) => { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = ruido!; f.type = tipo; f.frequency.value = hz; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random()); s.stop(t + dura); };
const golpe = (a: AudioContext, t: number, hz: number, vol: number, dura: number) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 0.6, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dura); };

export const pegar = (i = 0) => { toque(ImpactStyle.Medium); const a = va(); if (!a) return; const t = a.currentTime; golpe(a, t, 190 + i * 26, 0.24, 0.1); soplo(a, t, 'bandpass', 1500 + i * 180, 0.9, 0.16, 0.06); };
export const nivel = (n: number) => { toque(ImpactStyle.Light); const a = va(); if (a) golpe(a, a.currentTime, 260 + n * 58, 0.09, 0.07); };
export const papel = () => { const a = va(); if (!a) return; const t = a.currentTime; soplo(a, t, 'highpass', 2600, 0.5, 0.05, 0.16); soplo(a, t + 0.05, 'bandpass', 4200, 0.8, 0.05, 0.12); };
/** El plumón suena mientras el dedo se mueve, más fuerte si va rápido. */
export const rayar = (fuerza: number) => {
  const a = va(); if (!a) return; if (!pluma) { const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), h = a.createGain(); s.buffer = ruido!; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; g.gain.value = 0; l.frequency.value = 9; h.gain.value = 700; l.connect(h).connect(f.frequency); s.connect(f).connect(g).connect(a.destination); s.start(); l.start(); pluma = { g, f }; }
  const t = a.currentTime; pluma.f.frequency.setTargetAtTime(2300 + fuerza * 1500, t, 0.03); pluma.g.gain.setTargetAtTime(Math.min(1, fuerza) * 0.13, t, 0.02); pluma.g.gain.setTargetAtTime(0, t + 0.07, 0.04);
};
