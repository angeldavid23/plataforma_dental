import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { PacienteResumen } from '../datos/tipos';
import { mensajeDe, useClinica } from '../datos/contexto';
import { Cargando, ErrorTexto } from '../componentes/Base';
import { CitasProximas } from '../componentes/Citas';

export function Recordatorios() {
  const { fuente, base } = useClinica();
  const [pacientes, setPacientes] = useState<PacienteResumen[] | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setPacientes(await fuente.listarPacientes());
      setError('');
    } catch (e) {
      setError(mensajeDe(e));
    }
  }, [fuente]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el estado cambia cuando responde el servidor
    void cargar();
    // Si la página queda abierta de un día a otro, al volver muestra las citas correctas.
    const alVolver = () => {
      if (document.visibilityState === 'visible') void cargar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [cargar]);

  return (
    <>
      <Link to={base || '/'} className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold text-quirofano hover:underline">
        <ArrowLeft size={19} aria-hidden /> Pacientes
      </Link>
      <h1 className="mb-6 text-3xl font-bold sm:text-4xl">Recordatorios de cita</h1>
      {error && (
        <div className="mb-5 max-w-md space-y-4">
          <ErrorTexto>{error}</ErrorTexto>
          <button type="button" onClick={cargar} className="btn btn-principal">Intentar de nuevo</button>
        </div>
      )}
      {pacientes ? <CitasProximas pacientes={pacientes} onCambio={cargar} /> : !error && <Cargando texto="Cargando citas…" />}
    </>
  );
}
