import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

/** El trabajador que deja abrir la app sin conexión recibe aquí los nombres de lo que se compiló. El mapa se baja solo cuando se abre. */
const bolsillo: Plugin = { name: 'bolsillo', apply: 'build', enforce: 'post', generateBundle(_, b) {
  const todo = Object.keys(b).filter((f) => f.startsWith('assets/') && !/\.map$|[Mm]apa|maplibre|latin-ext|vietnamese|extra-/.test(f) && !f.endsWith('.woff'));
  this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('scripts/sw.js', 'utf8').replace('TODO = []', () => `TODO = ${JSON.stringify(['index.html', 'manifest.webmanifest', 'carton.webp', 'grano.png', 'icono-180.png', 'icono-192.png', ...todo])}`) });
} };
export default defineConfig({ define: { __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version) }, base: './', plugins: [react(), bolsillo], server: { port: 5180, strictPort: true }, build: { target: 'es2022', chunkSizeWarningLimit: 1300 } });
