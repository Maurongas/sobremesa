import '@fontsource/league-gothic/latin-400.css';
import '@fontsource/covered-by-your-grace/latin-400.css';
import './estilos.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { useApp } from './lib/guardado';
void useApp.getState().abrir();
createRoot(document.getElementById('raiz')!).render(<App />);
if (import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js');
