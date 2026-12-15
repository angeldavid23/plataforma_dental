import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, Link, RouterProvider } from 'react-router-dom';
import { Avisos, Cargando } from './componentes/Base';
import { Inicio } from './paginas/Inicio';
import { Expediente } from './paginas/Expediente';
import { Recordatorios } from './paginas/Recordatorios';
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import './index.css';

const pantallas = () => [
  { index: true, element: <Inicio /> },
  { path: 'pacientes/:id', element: <Expediente /> },
  { path: 'recordatorios', element: <Recordatorios /> },
];

// La demo y la clínica se descargan por separado: la demo no incluye la conexión a Supabase.
const router = createBrowserRouter([
  {
    path: '/demo',
    lazy: async () => ({ Component: (await import('./paginas/AppDemo')).AppDemo }),
    hydrateFallbackElement: <Cargando texto="Abriendo la demo…" />,
    children: pantallas(),
  },
  {
    path: '/',
    lazy: async () => ({ Component: (await import('./acceso/AppClinica')).AppClinica }),
    hydrateFallbackElement: <Cargando texto="Abriendo…" />,
    children: pantallas(),
  },
  {
    path: '*',
    element: (
      <main className="px-5 py-24 text-center">
        <h1 className="mb-4 text-3xl font-bold">Esta página no existe</h1>
        <Link to="/" className="btn btn-principal">Ir al inicio</Link>
      </main>
    ),
  },
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Avisos>
      <RouterProvider router={router} />
    </Avisos>
  </StrictMode>,
);
