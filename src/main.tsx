import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { basenameRutas } from './lib/datos';
import './estilos/fuentes.css';
import './estilos/tokens.css';
import './estilos/base.css';

const raiz = document.getElementById('raiz');
if (!raiz) throw new Error('No se encontró el elemento #raiz');

createRoot(raiz).render(
  <StrictMode>
    <BrowserRouter basename={basenameRutas}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
