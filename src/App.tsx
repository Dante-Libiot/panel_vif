import { Route, Routes } from 'react-router-dom';
import { Ficha } from './paginas/Ficha';
import { Inicio } from './paginas/Inicio';
import { NoEncontrada } from './paginas/NoEncontrada';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/comuna/:slug" element={<Ficha />} />
      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  );
}
