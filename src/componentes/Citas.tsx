import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CalendarPlus, MessageCircle } from 'lucide-react';
import type { Cita, PacienteResumen } from '../datos/tipos';
import { mensajeDe, useAviso, useClinica } from '../datos/contexto';
import {
  agenda, diaDeHoy, diaLargo, enlaceWhatsApp, horaHablada, mensajeRecordatorio, numeroWhatsApp, proximaCita,
  separarFecha, type CitaDePaciente,
} from '../lib/citas';
import { Campo, Dialogo, ErrorTexto } from './Base';

type Titular = Pick<PacienteResumen, 'nombre_completo' | 'telefono'>;

// La clínica suele abrir a la misma hora: se propone la última que se usó.
const CLAVE_HORA = 'clinica.hora-cita';
const horaHabitual = () => {
  const guardada = localStorage.getItem(CLAVE_HORA) ?? '';
  return /^\d{2}:\d{2}$/.test(guardada) ? guardada : '16:00';
};

// Los teléfonos de la demo son inventados, pero podrían ser de alguien: en su lugar se usa uno que escribe el visitante.
const CLAVE_PRUEBA = 'demo.whatsapp';
const esInventado = (numero: string) => numero.startsWith('502555001');

function NumeroDePrueba({ onCerrar, onListo }: { onCerrar: () => void; onListo: (numero: string) => void }) {
  const [telefono, setTelefono] = useState('');
  const [error, setError] = useState('');
  const abrir = (e: FormEvent) => {
    e.preventDefault();
    const numero = numeroWhatsApp(telefono);
    if (!numero) return setError('Escribe un número de Guatemala de 8 dígitos.');
    sessionStorage.setItem(CLAVE_PRUEBA, numero);
    onListo(numero);
  };
  return (
    <Dialogo titulo="Prueba el recordatorio" onCerrar={onCerrar}>
      <form onSubmit={abrir} noValidate className="space-y-4">
        <p>Los pacientes de la demo son inventados. Escribe tu número para ver cómo llega el mensaje.</p>
        <Campo etiqueta="Tu número de WhatsApp" type="tel" autoComplete="tel-national" autoFocus placeholder="Ej.: 5555 5555"
          value={telefono} onChange={(e) => setTelefono(e.target.value)} ayuda="No se guarda en ningún servidor." />
        {error && <ErrorTexto>{error}</ErrorTexto>}
        <button type="submit" className="btn btn-principal w-full">Abrir WhatsApp</button>
      </form>
    </Dialogo>
  );
}

function BotonRecordar({ paciente, cita, onCambio }: { paciente: Titular; cita: Cita; onCambio: () => Promise<void> }) {
  const { fuente, base } = useClinica();
  const avisar = useAviso();
  const [pidiendo, setPidiendo] = useState(false);
  const registrado = numeroWhatsApp(paciente.telefono);
  if (!registrado) {
    return (
      <span className="text-rojo">{paciente.telefono ? 'Teléfono incompleto' : 'Sin teléfono'}</span>
    );
  }

  const marcar = async () => {
    try {
      await fuente.marcarRecordatorio(cita.id);
      await onCambio();
    } catch {
      avisar('WhatsApp se abrió, pero no se pudo marcar el recordatorio.');
    }
  };
  const numero = base && esInventado(registrado) ? sessionStorage.getItem(CLAVE_PRUEBA) : registrado;
  const enlace = (n: string) => enlaceWhatsApp(n, mensajeRecordatorio(paciente.nombre_completo, cita, diaDeHoy()));
  const hecho = Boolean(cita.notificacion_enviada);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {hecho && <span className="font-semibold text-quirofano">Recordatorio abierto</span>}
      <a href={numero ? enlace(numero) : '#'} target="_blank" rel="noopener noreferrer"
        onClick={(e) => {
          if (numero) return void marcar();
          e.preventDefault();
          setPidiendo(true);
        }}
        className={hecho ? 'btn-texto inline-flex min-h-11 items-center' : 'btn btn-principal px-3'}
        aria-label={`${hecho ? 'Abrir de nuevo el recordatorio' : 'Recordar por WhatsApp'} a ${paciente.nombre_completo}`}>
        {hecho ? 'Abrir de nuevo' : <><MessageCircle size={19} aria-hidden /> Recordar por WhatsApp</>}
      </a>
      {pidiendo && (
        <NumeroDePrueba onCerrar={() => setPidiendo(false)} onListo={(n) => {
          window.open(enlace(n), '_blank', 'noopener,noreferrer');
          setPidiendo(false);
          void marcar();
        }} />
      )}
    </div>
  );
}

function Grupo({ titulo, citas, vacio, onCambio }: {
  titulo: string;
  citas: CitaDePaciente[];
  vacio: string;
  onCambio: () => Promise<void>;
}) {
  const { base } = useClinica();
  return (
    <div className="px-4 py-4 sm:px-5">
      <h3 className="font-bold">{titulo}</h3>
      {citas.length === 0 ? <p className="text-tinta-suave">{vacio}</p> : (
        <ul className="mt-1 divide-y divide-linea">
          {citas.map(({ paciente, cita }) => (
            <li key={cita.id} className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-3 last:pb-0">
              <div className="min-w-0">
                <Link to={`${base}/pacientes/${paciente.id}`} className="font-bold break-words hover:underline">
                  {paciente.nombre_completo}
                </Link>
                <p className="text-tinta-suave">
                  Desde {horaHablada(separarFecha(cita.fecha_cita).hora)}{cita.motivo && `, ${cita.motivo}`}
                </p>
              </div>
              <BotonRecordar paciente={paciente} cita={cita} onCambio={onCambio} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Citas de hoy, de mañana y las siguientes, con su recordatorio. */
export function CitasProximas({ pacientes, onCambio }: { pacientes: PacienteResumen[]; onCambio: () => Promise<void> }) {
  const { base } = useClinica();
  const { hoy, manana, despues } = agenda(pacientes, diaDeHoy());
  if (!hoy.length && !manana.length && !despues.length) {
    return (
      <div className="panel px-5 py-16 text-center">
        <p className="text-lg font-bold">No hay citas programadas</p>
        <p className="mt-1 text-tinta-suave">Abre el expediente de un paciente y pulsa «Programar cita».</p>
      </div>
    );
  }
  const faltan = manana.filter((c) => !c.cita.notificacion_enviada && numeroWhatsApp(c.paciente.telefono)).length;

  return (
    <section aria-labelledby="citas" className="panel divide-y divide-linea overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-5 bg-menta px-4 py-3 sm:px-5">
        <h2 id="citas" className="flex items-center gap-2 text-xl font-bold"><CalendarDays size={22} aria-hidden /> Citas</h2>
        {manana.length > 0 && (
          <p className="font-semibold">
            {faltan === 0 ? 'No quedan recordatorios por abrir'
              : faltan === 1 ? 'Falta 1 recordatorio para mañana' : `Faltan ${faltan} recordatorios para mañana`}
          </p>
        )}
      </div>
      {hoy.length > 0 && <Grupo titulo="Hoy" citas={hoy} vacio="" onCambio={onCambio} />}
      <Grupo titulo="Mañana" citas={manana} vacio="No hay citas para mañana." onCambio={onCambio} />
      {despues.length > 0 && (
        <details className="px-4 py-2 sm:px-5">
          <summary className="flex min-h-11 items-center font-semibold text-quirofano underline underline-offset-3">
            {despues.length === 1 ? 'Ver 1 cita más adelante' : `Ver ${despues.length} citas más adelante`}
          </summary>
          <ul className="divide-y divide-linea pb-2">
            {despues.map(({ paciente, cita, dia }) => (
              <li key={cita.id} className="flex flex-wrap justify-between gap-x-5 py-2.5">
                <Link to={`${base}/pacientes/${paciente.id}`} className="font-bold break-words hover:underline">
                  {paciente.nombre_completo}
                </Link>
                <span className="text-tinta-suave first-letter:uppercase">{diaLargo(dia)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function CitaDialogo({ paciente, cita, onCerrar, onGuardado }: {
  paciente: PacienteResumen;
  cita: Cita | null;
  onCerrar: () => void;
  onGuardado: () => Promise<void>;
}) {
  const { fuente } = useClinica();
  const avisar = useAviso();
  const hoy = diaDeHoy();
  const [f, setF] = useState(() => {
    const { dia, hora } = cita ? separarFecha(cita.fecha_cita) : { dia: '', hora: horaHabitual() };
    return { dia, hora, motivo: cita?.motivo ?? '' };
  });
  const [cancelando, setCancelando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const terminar = async (tarea: Promise<void>, aviso: string) => {
    setEnviando(true);
    setError('');
    try {
      await tarea;
    } catch (e) {
      setError(mensajeDe(e));
      setEnviando(false);
      return;
    }
    avisar(aviso);
    await onGuardado();
    onCerrar();
  };

  const guardar = (e: FormEvent) => {
    e.preventDefault();
    if (!f.dia) return setError('Elige el día de la cita.');
    if (f.dia < hoy) return setError('Ese día ya pasó. Elige hoy o una fecha próxima.');
    if (!f.hora) return setError('Escribe desde qué hora puede llegar el paciente.');
    localStorage.setItem(CLAVE_HORA, f.hora);
    void terminar(
      fuente.guardarCita(paciente.id, cita?.id ?? null, { ...f, motivo: f.motivo.trim() }),
      cita ? 'Cita actualizada' : 'Cita programada',
    );
  };

  if (cancelando && cita) {
    return (
      <Dialogo titulo="¿Cancelar la cita?" onCerrar={onCerrar}>
        <p className="mb-5">
          Se quitará la cita de {paciente.nombre_completo} del {diaLargo(separarFecha(cita.fecha_cita).dia)}. El paciente no recibe ningún aviso.
        </p>
        {error && <div className="mb-4"><ErrorTexto>{error}</ErrorTexto></div>}
        <div className="flex flex-wrap justify-end gap-2 max-sm:*:grow">
          <button type="button" disabled={enviando} onClick={() => setCancelando(false)} className="btn btn-borde">Conservar cita</button>
          <button type="button" disabled={enviando} onClick={() => terminar(fuente.cancelarCita(cita.id), 'Cita cancelada')} className="btn btn-principal">
            {enviando ? 'Cancelando…' : 'Cancelar cita'}
          </button>
        </div>
      </Dialogo>
    );
  }

  return (
    <Dialogo titulo={cita ? 'Cambiar cita' : 'Programar cita'} onCerrar={onCerrar}>
      <p className="-mt-3 mb-4 text-lg text-tinta-suave">{paciente.nombre_completo}</p>
      <form onSubmit={guardar} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Día" type="date" min={hoy} required autoFocus value={f.dia} onChange={(e) => setF({ ...f, dia: e.target.value })} />
          <Campo etiqueta="Puede llegar desde" type="time" required value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })} />
        </div>
        <Campo etiqueta="Motivo (opcional)" placeholder="Ej.: Control" autoComplete="off" value={f.motivo}
          ayuda="Solo lo ves tú. No aparece en el mensaje." onChange={(e) => setF({ ...f, motivo: e.target.value })} />
        {error && <ErrorTexto>{error}</ErrorTexto>}
        <button type="submit" disabled={enviando} className="btn btn-principal w-full">
          {enviando ? 'Guardando…' : cita ? 'Guardar cambios' : 'Programar cita'}
        </button>
        {cita && (
          <button type="button" disabled={enviando} onClick={() => { setError(''); setCancelando(true); }} className="btn-texto min-h-11 w-full">
            Cancelar esta cita
          </button>
        )}
      </form>
    </Dialogo>
  );
}

/** Próxima cita dentro del expediente. */
export function CitaDelPaciente({ paciente, onCambio }: { paciente: PacienteResumen; onCambio: () => Promise<void> }) {
  const [abierto, setAbierto] = useState(false);
  const cita = proximaCita(paciente.citas, diaDeHoy());
  const fecha = cita && separarFecha(cita.fecha_cita);

  return (
    <div className="panel mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-5">
      <p className="min-w-0">
        <span className="block font-bold">Próxima cita</span>
        {fecha ? (
          <span className="block first-letter:uppercase">{diaLargo(fecha.dia)}, desde {horaHablada(fecha.hora)}</span>
        ) : <span className="text-tinta-suave">Sin programar</span>}
        {cita?.motivo && <span className="block break-words text-tinta-suave">{cita.motivo}</span>}
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {cita && <BotonRecordar paciente={paciente} cita={cita} onCambio={onCambio} />}
        <button type="button" onClick={() => setAbierto(true)} className="btn btn-borde">
          {cita ? 'Cambiar cita' : <><CalendarPlus size={19} aria-hidden /> Programar cita</>}
        </button>
      </div>
      {abierto && <CitaDialogo paciente={paciente} cita={cita} onCerrar={() => setAbierto(false)} onGuardado={onCambio} />}
    </div>
  );
}
