import { Route, Routes } from 'react-router-dom';
import { ComoFunciona } from './paginas/ComoFunciona';
import { Ficha } from './paginas/Ficha';
import { Inicio } from './paginas/Inicio';
import { NoEncontrada } from './paginas/NoEncontrada';
import { Versiones } from './paginas/Versiones';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/comuna/:slug" element={<Ficha />} />
      <Route path="/como-funciona" element={<ComoFunciona />} />
      <Route path="/versiones" element={<Versiones />} />
      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  );
}
