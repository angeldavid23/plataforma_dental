import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { crearFuenteDemo } from '../datos/fuenteDemo';
import { ClinicaContext } from '../datos/contexto';
import { Marco } from '../componentes/Marco';

export function AppDemo() {
  const [clinica] = useState(() => ({ fuente: crearFuenteDemo(), base: '/demo' }));
  return (
    <ClinicaContext value={clinica}>
      <Marco
        acciones={
          <Link to="/" className="flex min-h-11 items-center rounded-lg px-3 font-semibold hover:bg-quirofano-oscuro">
            Salir de la demo
          </Link>
        }
        aviso={
          <p className="bg-menta-fuerte px-4 py-2 text-center">
            <strong>Demo con pacientes inventados.</strong> Puedes cambiar todo; al recargar la página vuelve a empezar.
          </p>
        }
      >
        <Outlet />
      </Marco>
    </ClinicaContext>
  );
}
