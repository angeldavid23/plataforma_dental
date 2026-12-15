import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { mensajeDe, useAviso, useClinica } from '../datos/contexto';
import { Campo, Dialogo, ErrorTexto } from './Base';

export function NuevoPaciente({ onCerrar }: { onCerrar: () => void }) {
  const { fuente, base } = useClinica();
  const avisar = useAviso();
  const navegar = useNavigate();
  const [f, setF] = useState({ nombre: '', telefono: '', servicio: '', costo: '' });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    const nombre = f.nombre.trim();
    if (!nombre) return setError('Escribe el nombre del paciente.');
    const servicio = f.servicio.trim();
    const costo = Number(f.costo || 0);
    setEnviando(true);
    setError('');
    let id: string;
    try {
      id = await fuente.crearPaciente(nombre, f.telefono.trim());
    } catch (fallo) {
      setError(mensajeDe(fallo));
      setEnviando(false);
      return;
    }
    let aviso = 'Paciente creado';
    if (servicio || costo > 0) {
      try {
        await fuente.crearTratamiento(id, { servicio: servicio || 'Tratamiento inicial', costo });
      } catch {
        // El paciente ya existe: repetir el formulario lo duplicaría.
        aviso = 'Paciente creado, pero el tratamiento no se guardó. Agrégalo en «Tratamientos».';
      }
    }
    avisar(aviso);
    navegar(`${base}/pacientes/${id}`);
  };

  const campo = (c: keyof typeof f) => ({
    value: f[c],
    onChange: (e: { target: { value: string } }) => setF({ ...f, [c]: e.target.value }),
  });

  return (
    <Dialogo titulo="Nuevo paciente" onCerrar={onCerrar}>
      <form onSubmit={crear} className="space-y-4">
        <Campo etiqueta="Nombre completo" required autoFocus autoComplete="off" {...campo('nombre')} />
        <Campo etiqueta="Teléfono celular" type="tel" autoComplete="off" {...campo('telefono')} />
        <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
          <Campo etiqueta="Tratamiento (opcional)" placeholder="Ej.: Limpieza dental" {...campo('servicio')} />
          <Campo etiqueta="Costo total (Q)" type="number" inputMode="decimal" min="0" step="0.01" placeholder="0.00" {...campo('costo')} />
        </div>
        <p className="text-tinta-suave">Después podrás completar sus datos, historia médica y odontograma.</p>
        {error && <ErrorTexto>{error}</ErrorTexto>}
        <button type="submit" disabled={enviando} className="btn btn-principal w-full">
          {enviando ? 'Creando…' : 'Crear paciente'}
        </button>
      </form>
    </Dialogo>
  );
}
