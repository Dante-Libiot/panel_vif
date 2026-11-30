import { Route, Routes } from 'react-router-dom';
import { ComoFunciona } from './paginas/ComoFunciona';
import { Ficha } from './paginas/Ficha';
import { Inicio } from './paginas/Inicio';
import { NoEncontrada } from './paginas/NoEncontrada';
import { Resultados } from './paginas/Resultados';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/comuna/:slug" element={<Ficha />} />
      <Route path="/resultados" element={<Resultados />} />
      <Route path="/como-funciona" element={<ComoFunciona />} />
      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  );
}
