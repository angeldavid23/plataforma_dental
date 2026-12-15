import { useEffect, useState, type FormEvent } from 'react';
import type { Abono, Tratamiento } from '../datos/tipos';
import { mensajeDe, useAviso, useClinica } from '../datos/contexto';
import { fechaCorta, quetzales, validarAbono } from '../lib/reglas';
import { Campo, Dialogo, ErrorTexto } from './Base';

function Historial({ tratamientoId }: { tratamientoId: string }) {
  const { fuente } = useClinica();
  const [abonos, setAbonos] = useState<Abono[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    fuente.listarAbonos(tratamientoId).then(
      (a) => vigente && setAbonos(a),
      (e) => vigente && setError(mensajeDe(e)),
    );
    return () => {
      vigente = false;
    };
  }, [fuente, tratamientoId]);

  if (error) return <ErrorTexto>{error}</ErrorTexto>;
  if (!abonos) return <p className="text-tinta-suave">Cargando abonos…</p>;
  if (!abonos.length) return <p className="text-tinta-suave">Todavía no hay abonos.</p>;
  return (
    <ul className="max-h-56 divide-y divide-linea overflow-y-auto">
      {abonos.map((a) => (
        <li key={a.id} className="flex justify-between gap-4 py-2">
          <span>{fechaCorta(a.fecha_pago)}</span>
          <span className="font-semibold tabular-nums">{quetzales(a.monto)}</span>
        </li>
      ))}
    </ul>
  );
}

export function AbonoDialogo({ nombre, tratamientos, onCerrar, onGuardado }: {
  nombre: string;
  tratamientos: Tratamiento[];
  onCerrar: () => void;
  onGuardado: () => Promise<void>;
}) {
  const { fuente } = useClinica();
  const avisar = useAviso();
  const conSaldo = tratamientos.filter((t) => t.saldo_pendiente > 0);
  const opciones = conSaldo.length ? conSaldo : tratamientos;
  const [id, setId] = useState(opciones[0].id);
  const [monto, setMonto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const actual = opciones.find((t) => t.id === id) ?? opciones[0];
  const pagado = actual.saldo_pendiente <= 0;

  const registrar = async (e: FormEvent) => {
    e.preventDefault();
    const valor = Number(monto);
    const problema = validarAbono(valor, actual.saldo_pendiente);
    if (problema) return setError(problema);
    setError('');
    setEnviando(true);
    try {
      await fuente.registrarAbono(actual.id, valor);
    } catch (fallo) {
      setError(mensajeDe(fallo));
      setEnviando(false);
      return;
    }
    avisar(`Abono de ${quetzales(valor)} registrado`);
    await onGuardado();
    onCerrar();
  };

  return (
    <Dialogo titulo={pagado ? 'Abonos' : 'Registrar abono'} onCerrar={onCerrar}>
      <p className="-mt-3 mb-4 text-lg text-tinta-suave">{nombre}</p>
      {opciones.length > 1 ? (
        <label className="mb-4 block">
          <span className="mb-1 block font-semibold">Tratamiento</span>
          <select className="campo" value={id} onChange={(e) => { setId(e.target.value); setMonto(''); setError(''); }}>
            {opciones.map((t) => (
              <option key={t.id} value={t.id}>{t.nombre_servicio} ({quetzales(t.saldo_pendiente)})</option>
            ))}
          </select>
        </label>
      ) : (
        <p className="mb-1 font-semibold">{actual.nombre_servicio}</p>
      )}
      <p className="mb-5">
        Saldo:{' '}
        <strong className={`text-xl tabular-nums ${pagado ? 'text-quirofano' : 'text-rojo'}`}>{quetzales(actual.saldo_pendiente)}</strong>{' '}
        de {quetzales(actual.costo_total)}
      </p>
      {!pagado && (
        <form onSubmit={registrar} noValidate className="space-y-4">
          <Campo etiqueta="Monto recibido (Q)" type="number" inputMode="decimal" min="0.01" step="0.01" autoFocus
            placeholder="0.00" value={monto} onChange={(e) => setMonto(e.target.value)} />
          <button type="button" onClick={() => setMonto(String(actual.saldo_pendiente))} className="btn-texto min-h-11">
            Pagar el saldo completo
          </button>
          {error && <ErrorTexto>{error}</ErrorTexto>}
          <button type="submit" disabled={enviando} className="btn btn-principal w-full">
            {enviando ? 'Registrando…' : 'Registrar abono'}
          </button>
        </form>
      )}
      <h3 className="mb-2 mt-6 border-t border-linea pt-5 font-bold">Abonos anteriores</h3>
      <Historial key={actual.id} tratamientoId={actual.id} />
    </Dialogo>
  );
}
