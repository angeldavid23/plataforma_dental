import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, FolderOpen, Search, UserPlus } from 'lucide-react';
import type { PacienteResumen } from '../datos/tipos';
import { mensajeDe, useClinica } from '../datos/contexto';
import { diaDeHoy, recordatoriosPendientes } from '../lib/citas';
import { filtrarPacientes, quetzales, saldoTotal } from '../lib/reglas';
import { Cargando, ErrorTexto } from '../componentes/Base';
import { AbonoDialogo } from '../componentes/AbonoDialogo';
import { NuevoPaciente } from '../componentes/NuevoPaciente';

function resumenTratamientos({ tratamientos }: PacienteResumen): string {
  if (!tratamientos.length) return 'Sin tratamientos';
  const otros = tratamientos.length - 1;
  return tratamientos[0].nombre_servicio + (otros ? ` y ${otros} más` : '');
}

export function Inicio() {
  const { fuente, base } = useClinica();
  const [pacientes, setPacientes] = useState<PacienteResumen[] | null>(null);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [soloConSaldo, setSoloConSaldo] = useState(false);
  const [creando, setCreando] = useState(false);
  const [abonando, setAbonando] = useState<PacienteResumen | null>(null);

  const cargar = useCallback(async () => {
    try {
      const lista = await fuente.listarPacientes();
      setPacientes(lista);
      setError('');
    } catch (e) {
      setError(mensajeDe(e));
    }
  }, [fuente]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el estado cambia cuando responde el servidor
    void cargar();
    // Si la página queda abierta de un día a otro, al volver actualiza los recordatorios que faltan.
    const alVolver = () => {
      if (document.visibilityState === 'visible') void cargar();
    };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [cargar]);

  if (!pacientes) {
    if (!error) return <Cargando texto="Cargando pacientes…" />;
    return (
      <div className="mx-auto max-w-md space-y-4 py-16">
        <ErrorTexto>{error}</ErrorTexto>
        <button type="button" onClick={cargar} className="btn btn-principal">Intentar de nuevo</button>
      </div>
    );
  }

  const conSaldo = pacientes.filter((p) => saldoTotal(p) > 0);
  const porRecordar = recordatoriosPendientes(pacientes, diaDeHoy());
  const visibles = filtrarPacientes(pacientes, busqueda, soloConSaldo);
  const filtro = (activo: boolean) =>
    `min-h-11 rounded-md px-4 font-semibold ${activo ? 'bg-quirofano text-white' : 'hover:bg-menta'}`;

  return (
    <>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Pacientes</h1>
          <p className="mt-2 text-lg text-tinta-suave">
            {conSaldo.length ? (
              <>
                <strong className="text-tinta">{quetzales(conSaldo.reduce((s, p) => s + saldoTotal(p), 0))}</strong> por cobrar a{' '}
                {conSaldo.length} {conSaldo.length === 1 ? 'paciente' : 'pacientes'}
              </>
            ) : 'No hay saldos pendientes'}
          </p>
          <Link to={`${base}/recordatorios`} className="btn-texto mt-1 inline-flex min-h-11 items-center">
            Recordatorios de cita{porRecordar > 0 && (
              <>&nbsp;({porRecordar}<span className="sr-only"> {porRecordar === 1 ? 'pendiente' : 'pendientes'}</span>)</>
            )}
          </Link>
        </div>
        <button type="button" onClick={() => setCreando(true)} className="btn btn-principal max-sm:w-full">
          <UserPlus size={20} aria-hidden /> Nuevo paciente
        </button>
      </div>

      {error && <div className="mb-5"><ErrorTexto>{error}</ErrorTexto></div>}

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-0 grow basis-72">
          <Search size={20} aria-hidden className="absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta-suave" />
          <input type="search" aria-label="Buscar paciente" placeholder="Buscar por nombre o teléfono" value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)} className="campo min-h-[3.25rem] pl-11" />
        </div>
        <div role="group" aria-label="Filtrar pacientes" className="panel flex p-[3px] max-sm:grow max-sm:*:grow">
          <button type="button" aria-pressed={!soloConSaldo} onClick={() => setSoloConSaldo(false)} className={filtro(!soloConSaldo)}>Todos</button>
          <button type="button" aria-pressed={soloConSaldo} onClick={() => setSoloConSaldo(true)} className={filtro(soloConSaldo)}>Con saldo</button>
        </div>
      </div>

      {visibles.length === 0 ? (
        <div className="panel px-5 py-16 text-center">
          {pacientes.length === 0 ? (
            <>
              <p className="mb-4 text-lg">Todavía no hay pacientes.</p>
              <button type="button" onClick={() => setCreando(true)} className="btn btn-principal">Agregar el primero</button>
            </>
          ) : (
            <>
              <p className="mb-4 text-lg">Ningún paciente coincide con la búsqueda.</p>
              <button type="button" className="btn btn-borde" onClick={() => { setBusqueda(''); setSoloConSaldo(false); }}>
                Ver todos los pacientes
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className="panel divide-y divide-linea overflow-hidden">
          {visibles.map((p) => {
            const saldo = saldoTotal(p);
            return (
              <li key={p.id} className="grid items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-5 md:grid-cols-[1.2fr_1fr_7.5rem] lg:grid-cols-[1.2fr_1.1fr_7.5rem_auto]">
                <div className="min-w-0">
                  <Link to={`${base}/pacientes/${p.id}`} className="text-lg font-bold leading-snug break-words hover:underline">
                    {p.nombre_completo}
                  </Link>
                  <p className="text-tinta-suave">{p.telefono || 'Sin teléfono'}</p>
                </div>
                <p className="min-w-0 break-words text-tinta-suave">{resumenTratamientos(p)}</p>
                <p className="md:text-right">
                  {saldo > 0 ? (
                    <>
                      <span className="block text-lg font-bold tabular-nums text-rojo max-md:inline">{quetzales(saldo)}</span>
                      <span className="text-sm text-tinta-suave max-md:ml-2">por cobrar</span>
                    </>
                  ) : (
                    <span className="font-semibold text-quirofano">{p.tratamientos.length ? 'Pagado' : 'Sin saldo'}</span>
                  )}
                </p>
                <div className="flex gap-2 max-md:*:grow md:col-span-3 md:justify-end lg:col-span-1 lg:w-[21.5rem]">
                  {saldo > 0 && (
                    <button type="button" onClick={() => setAbonando(p)} className="btn btn-borde px-3"
                      aria-label={`Registrar abono de ${p.nombre_completo}`}>
                      <Banknote size={19} aria-hidden className="max-sm:hidden" /> Registrar abono
                    </button>
                  )}
                  <Link to={`${base}/pacientes/${p.id}`} className="btn btn-borde px-3" aria-label={`Abrir expediente de ${p.nombre_completo}`}>
                    <FolderOpen size={19} aria-hidden className="max-sm:hidden" /> Expediente
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {creando && <NuevoPaciente onCerrar={() => setCreando(false)} />}
      {abonando && (
        <AbonoDialogo nombre={abonando.nombre_completo} tratamientos={abonando.tratamientos}
          onCerrar={() => setAbonando(null)} onGuardado={cargar} />
      )}
    </>
  );
}
