import { useCallback, useEffect, useState } from 'react';
import { Link, useBlocker, useParams } from 'react-router-dom';
import { ArrowLeft, Phone, TriangleAlert } from 'lucide-react';
import type { Antecedentes, Dientes, Expediente as Datos } from '../datos/tipos';
import { mensajeDe, useAviso, useClinica } from '../datos/contexto';
import { alertasMedicas } from '../lib/reglas';
import { Campo, Cargando, Dialogo, ErrorTexto } from '../componentes/Base';
import { CitaDelPaciente } from '../componentes/Citas';
import { Historia } from '../componentes/Historia';
import { Odontograma } from '../componentes/Odontograma';
import { Tratamientos } from '../componentes/Tratamientos';

interface Formulario {
  nombre: string;
  telefono: string;
  antecedentes: Antecedentes;
  dientes: Dientes;
}

const aFormulario = (d: Datos): Formulario => ({
  nombre: d.nombre_completo ?? '', telefono: d.telefono ?? '', antecedentes: d.antecedentes, dientes: d.dientes,
});

const PESTANAS = ['Datos', 'Historia', 'Odontograma', 'Tratamientos'] as const;
type Pestana = (typeof PESTANAS)[number];

const CAMPOS: [id: string, etiqueta: string, tipo?: string][] = [
  ['fecha_nacimiento', 'Fecha de nacimiento', 'date'],
  ['fecha_examen', 'Fecha de examen', 'date'],
  ['direccion', 'Dirección'],
  ['ciudad', 'Ciudad'],
  ['tel_casa', 'Teléfono de casa', 'tel'],
  ['estado_civil', 'Estado civil'],
  ['ocupacion', 'Ocupación'],
  ['recomendado_por', 'Recomendado por'],
];

function Editor({ inicial, recargar }: { inicial: Datos; recargar: () => Promise<Datos> }) {
  const { fuente, base } = useClinica();
  const avisar = useAviso();
  const [paciente, setPaciente] = useState(inicial);
  const [guardado, setGuardado] = useState(() => aFormulario(inicial));
  const [form, setForm] = useState(guardado);
  const [pestana, setPestana] = useState<Pestana>('Datos');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const pendiente = form !== guardado;
  const bloqueo = useBlocker(pendiente);

  useEffect(() => {
    if (!pendiente) return;
    const avisarSalida = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', avisarSalida);
    return () => window.removeEventListener('beforeunload', avisarSalida);
  }, [pendiente]);

  const guardar = async () => {
    const limpio = { ...form, nombre: form.nombre.trim(), telefono: form.telefono.trim() };
    if (!limpio.nombre) {
      setPestana('Datos');
      setError('Escribe el nombre del paciente.');
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await fuente.guardarExpediente(paciente.id, { ...limpio, dientesAntes: guardado.dientes });
      setGuardado(limpio);
      setForm(limpio);
      setPaciente((p) => ({ ...p, nombre_completo: limpio.nombre, telefono: limpio.telefono }));
      avisar('Cambios guardados');
    } catch (e) {
      setError(`${mensajeDe(e)} Tus cambios siguen en pantalla.`);
      // Si se alcanzó a guardar una parte, el siguiente intento parte de lo que realmente quedó en la base.
      await recargar().then((d) => setGuardado(aFormulario(d)), () => {});
    }
    setEnviando(false);
  };

  /** Trae lo que se guarda al momento, sin tocar los cambios pendientes del formulario. */
  const refrescar = async () => {
    try {
      const { tratamientos, citas } = await recargar();
      setPaciente((p) => ({ ...p, tratamientos, citas }));
    } catch (e) {
      setError(mensajeDe(e));
    }
  };

  const alertas = alertasMedicas(form.antecedentes);
  const info = form.antecedentes.infoGeneral;
  const ponerInfo = (id: string, v: string) =>
    setForm({ ...form, antecedentes: { ...form.antecedentes, infoGeneral: { ...info, [id]: v } } });

  return (
    <>
      <Link to={base || '/'} className="mb-3 inline-flex min-h-11 items-center gap-2 font-semibold text-quirofano hover:underline">
        <ArrowLeft size={19} aria-hidden /> Pacientes
      </Link>
      <h1 className="text-3xl font-bold break-words sm:text-4xl">{paciente.nombre_completo}</h1>
      {paciente.telefono && (
        <a href={`tel:${paciente.telefono.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-11 items-center gap-2 text-lg text-tinta-suave hover:underline">
          <Phone size={18} aria-hidden /> {paciente.telefono}
        </a>
      )}
      {alertas.length > 0 && (
        <p className="mt-2 flex items-start gap-2.5 rounded-lg bg-rojo-suave px-4 py-3 text-rojo">
          <TriangleAlert size={21} aria-hidden className="mt-0.5 shrink-0" />
          <span><strong>Antes de atender:</strong> {alertas.join(', ')}</span>
        </p>
      )}

      <CitaDelPaciente paciente={paciente} onCambio={refrescar} />

      <div role="group" aria-label="Secciones del expediente" className="mb-6 mt-6 flex overflow-x-auto [scrollbar-width:none] border-b border-linea">
        {PESTANAS.map((p) => (
          <button key={p} type="button" aria-pressed={pestana === p} onClick={() => setPestana(p)}
            className={`min-h-12 shrink-0 border-b-4 px-1.5 text-[0.95rem] font-semibold max-sm:grow sm:text-base -outline-offset-4 sm:px-5 ${
              pestana === p ? 'border-quirofano text-quirofano' : 'border-transparent text-tinta-suave hover:border-menta-fuerte'
            }`}>
            {p}
          </button>
        ))}
      </div>

      <fieldset disabled={enviando} className="min-w-0">
        {pestana === 'Datos' && (
          <div className="panel grid gap-x-5 gap-y-4 px-4 py-5 sm:grid-cols-2 sm:px-6 sm:py-6">
            <Campo etiqueta="Nombre completo" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            <Campo etiqueta="Teléfono celular" type="tel" value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} />
            {CAMPOS.map(([id, etiqueta, tipo]) => (
              <Campo key={id} etiqueta={etiqueta} type={tipo ?? 'text'} value={info[id] ?? ''} onChange={(e) => ponerInfo(id, e.target.value)} />
            ))}
          </div>
        )}
        {pestana === 'Historia' && (
          <Historia valor={form.antecedentes} onCambio={(antecedentes) => setForm({ ...form, antecedentes })} />
        )}
        {pestana === 'Odontograma' && (
          <Odontograma dientes={form.dientes} onCambio={(dientes) => setForm({ ...form, dientes })} />
        )}
      </fieldset>
      {pestana === 'Tratamientos' && <Tratamientos paciente={paciente} onCambio={refrescar} />}

      {(pendiente || error) && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-linea bg-white px-4 py-3 shadow-[0_-4px_16px_rgb(10_60_54/0.1)] sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            {error ? <ErrorTexto>{error}</ErrorTexto> : <p className="font-semibold max-sm:hidden">Tienes cambios sin guardar</p>}
            <div className="flex gap-2 max-sm:w-full max-sm:*:grow sm:ml-auto">
              {pendiente ? (
                <>
                  <button type="button" disabled={enviando} onClick={() => { setForm(guardado); setError(''); }} className="btn btn-borde">Descartar</button>
                  <button type="button" disabled={enviando} onClick={guardar} className="btn btn-principal">
                    {enviando ? 'Guardando…' : 'Guardar cambios'}
                  </button>
                </>
              ) : (
                <button type="button" onClick={() => setError('')} className="btn btn-borde">Entendido</button>
              )}
            </div>
          </div>
        </div>
      )}

      {bloqueo.state === 'blocked' && (
        <Dialogo titulo="Tienes cambios sin guardar" onCerrar={() => bloqueo.reset()}>
          <p className="mb-6">Si sales ahora, se perderán los cambios de este expediente.</p>
          <div className="flex flex-wrap justify-end gap-2 max-sm:*:grow">
            <button type="button" onClick={() => bloqueo.proceed()} className="btn btn-borde">Salir sin guardar</button>
            <button type="button" onClick={() => bloqueo.reset()} className="btn btn-principal">Seguir editando</button>
          </div>
        </Dialogo>
      )}
    </>
  );
}

export function Expediente() {
  const { id = '' } = useParams();
  const { fuente, base } = useClinica();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState('');
  const recargar = useCallback(() => fuente.obtenerExpediente(id), [fuente, id]);

  useEffect(() => {
    let vigente = true;
    recargar().then(
      (d) => vigente && setDatos(d),
      (e) => vigente && setError(mensajeDe(e)),
    );
    return () => {
      vigente = false;
    };
  }, [recargar]);

  if (error) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-16">
        <ErrorTexto>{error}</ErrorTexto>
        <Link to={base || '/'} className="btn btn-principal">Volver a pacientes</Link>
      </div>
    );
  }
  if (!datos || datos.id !== id) return <Cargando texto="Abriendo expediente…" />;
  return <Editor key={id} inicial={datos} recargar={recargar} />;
}
