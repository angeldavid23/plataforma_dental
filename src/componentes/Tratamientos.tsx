import { useState, type FormEvent } from 'react';
import { Banknote, Pencil, Plus } from 'lucide-react';
import type { Expediente, Tratamiento } from '../datos/tipos';
import { mensajeDe, useAviso, useClinica } from '../datos/contexto';
import { quetzales } from '../lib/reglas';
import { AbonoDialogo } from './AbonoDialogo';
import { Campo, Dialogo, ErrorTexto } from './Base';

function FormularioTratamiento({ pacienteId, tratamiento, onCerrar, onGuardado }: {
  pacienteId: string;
  tratamiento: Tratamiento | null;
  onCerrar: () => void;
  onGuardado: () => Promise<void>;
}) {
  const { fuente } = useClinica();
  const avisar = useAviso();
  const [servicio, setServicio] = useState(tratamiento?.nombre_servicio ?? '');
  const [costo, setCosto] = useState(tratamiento ? String(tratamiento.costo_total) : '');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    const datos = { servicio: servicio.trim(), costo: Number(costo) };
    if (!datos.servicio) return setError('Escribe el nombre del tratamiento.');
    setEnviando(true);
    setError('');
    try {
      if (tratamiento) await fuente.editarTratamiento(tratamiento.id, datos);
      else await fuente.crearTratamiento(pacienteId, datos);
    } catch (fallo) {
      setError(mensajeDe(fallo));
      setEnviando(false);
      return;
    }
    avisar('Tratamiento guardado');
    await onGuardado();
    onCerrar();
  };

  return (
    <Dialogo titulo={tratamiento ? 'Editar tratamiento' : 'Agregar tratamiento'} onCerrar={onCerrar}>
      <form onSubmit={guardar} className="space-y-4">
        <Campo etiqueta="Tratamiento" required autoFocus placeholder="Ej.: Resina, ortodoncia" value={servicio}
          onChange={(e) => setServicio(e.target.value)} />
        <Campo etiqueta="Costo total (Q)" required type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00"
          value={costo} onChange={(e) => setCosto(e.target.value)}
          ayuda={tratamiento ? 'Los abonos ya registrados se conservan y el saldo se recalcula.' : undefined} />
        {error && <ErrorTexto>{error}</ErrorTexto>}
        <button type="submit" disabled={enviando} className="btn btn-principal w-full">
          {enviando ? 'Guardando…' : 'Guardar tratamiento'}
        </button>
      </form>
    </Dialogo>
  );
}

export function Tratamientos({ paciente, onCambio }: { paciente: Expediente; onCambio: () => Promise<void> }) {
  const [editando, setEditando] = useState<Tratamiento | 'nuevo' | null>(null);
  const [abonando, setAbonando] = useState<Tratamiento | null>(null);

  return (
    <>
      {paciente.tratamientos.length === 0 ? (
        <p className="panel mb-4 px-5 py-12 text-center text-lg">Este paciente todavía no tiene tratamientos.</p>
      ) : (
        <ul className="panel mb-4 divide-y divide-linea">
          {paciente.tratamientos.map((t) => {
            const pagado = t.saldo_pendiente <= 0;
            const abonado = t.costo_total - t.saldo_pendiente;
            const avance = t.costo_total > 0 ? Math.min(100, (abonado / t.costo_total) * 100) : 100;
            return (
              <li key={t.id} className="px-4 py-5 sm:px-6">
                <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                  <div className="min-w-0">
                    <h3 className="text-lg font-bold break-words">{t.nombre_servicio}</h3>
                    <p className="text-tinta-suave">{quetzales(abonado)} abonados de {quetzales(t.costo_total)}</p>
                  </div>
                  <p className={`text-xl font-bold tabular-nums ${pagado ? 'text-quirofano' : 'text-rojo'}`}>
                    {pagado ? 'Pagado' : `Debe ${quetzales(t.saldo_pendiente)}`}
                  </p>
                </div>
                <div aria-hidden className="my-4 h-2 overflow-hidden rounded-full bg-menta">
                  <div className="h-full bg-quirofano" style={{ width: `${avance}%` }} />
                </div>
                <div className="flex flex-wrap gap-2 max-sm:*:grow">
                  <button type="button" onClick={() => setAbonando(t)} className="btn btn-borde">
                    <Banknote size={19} aria-hidden /> {pagado ? 'Ver abonos' : 'Registrar abono'}
                  </button>
                  <button type="button" onClick={() => setEditando(t)} className="btn btn-borde">
                    <Pencil size={17} aria-hidden /> Editar
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" onClick={() => setEditando('nuevo')} className="btn btn-principal max-sm:w-full">
        <Plus size={20} aria-hidden /> Agregar tratamiento
      </button>

      {editando && (
        <FormularioTratamiento pacienteId={paciente.id} tratamiento={editando === 'nuevo' ? null : editando}
          onCerrar={() => setEditando(null)} onGuardado={onCambio} />
      )}
      {abonando && (
        <AbonoDialogo nombre={paciente.nombre_completo} tratamientos={[abonando]}
          onCerrar={() => setAbonando(null)} onGuardado={onCambio} />
      )}
    </>
  );
}
