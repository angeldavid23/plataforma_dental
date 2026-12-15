import type { Cita, PacienteResumen } from '../datos/tipos';

// Guatemala no cambia de horario: siempre está 6 horas detrás de UTC.
// Se calcula así para que el día sea el correcto aunque el equipo tenga otra zona horaria.
const SEIS_HORAS = 6 * 3_600_000;
const enGuatemala = (ms: number) => new Date(ms - SEIS_HORAS).toISOString();

/** Día de hoy en Guatemala, como AAAA-MM-DD. */
export const diaDeHoy = (ahora = Date.now()) => enGuatemala(ahora).slice(0, 10);

export const sumarDias = (dia: string, n: number) =>
  new Date(Date.parse(`${dia}T00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export const unirFecha = (dia: string, hora: string) => `${dia}T${hora}:00-06:00`;

export function separarFecha(valor: string): { dia: string; hora: string } {
  const local = enGuatemala(Date.parse(valor));
  return { dia: local.slice(0, 10), hora: local.slice(11, 16) };
}

export const diaLargo = (dia: string) =>
  new Date(`${dia}T00:00Z`)
    .toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .replace(',', '');

/** «16:00» pasa a «las 4 de la tarde». */
export function horaHablada(hora: string): string {
  const [h, m] = hora.split(':').map(Number);
  const doce = h % 12 || 12;
  const momento = h === 12 ? 'del mediodía' : h < 12 ? 'de la mañana' : h < 19 ? 'de la tarde' : 'de la noche';
  return `${doce === 1 ? 'la' : 'las'} ${doce}${m ? `:${String(m).padStart(2, '0')}` : ''} ${momento}`;
}

/** Devuelve el número con código de país, o null si no es un teléfono de Guatemala completo. */
export function numeroWhatsApp(telefono: string | null): string | null {
  const numero = (telefono ?? '').replace(/\D/g, '').replace(/^(00)?502(?=\d{8}$)/, '');
  return /^[2-7]\d{7}$/.test(numero) ? `502${numero}` : null;
}

/** No menciona el motivo: otra persona podría leer el teléfono del paciente. */
export function mensajeRecordatorio(nombre: string, cita: Pick<Cita, 'fecha_cita'>, hoy: string): string {
  const { dia, hora } = separarFecha(cita.fecha_cita);
  const cuando = dia === hoy ? `hoy, ${diaLargo(dia)},`
    : dia === sumarDias(hoy, 1) ? `mañana, ${diaLargo(dia)},`
      : `el ${diaLargo(dia)}`;
  return `Hola, ${nombre.trim().split(/\s+/)[0]}. Le recordamos que ${cuando} tiene su cita en Clínica Dental. `
    + `Puede acercarse a partir de ${horaHablada(hora)}. Si no puede asistir, por favor avísenos por este medio.`;
}

/** Abre directo el chat de ese número, con el mensaje ya escrito. */
export const enlaceWhatsApp = (numero: string, mensaje: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

/** La primera cita de hoy en adelante. Las anteriores quedan como historial. */
export function proximaCita(citas: Cita[], hoy: string): Cita | null {
  return citas
    .filter((c) => separarFecha(c.fecha_cita).dia >= hoy)
    .sort((a, b) => Date.parse(a.fecha_cita) - Date.parse(b.fecha_cita))[0] ?? null;
}

export interface CitaDePaciente {
  paciente: PacienteResumen;
  cita: Cita;
  dia: string;
}

export function agenda(pacientes: PacienteResumen[], hoy: string) {
  const todas = pacientes
    .flatMap((paciente): CitaDePaciente[] => {
      const cita = proximaCita(paciente.citas, hoy);
      return cita ? [{ paciente, cita, dia: separarFecha(cita.fecha_cita).dia }] : [];
    })
    .sort((a, b) => Date.parse(a.cita.fecha_cita) - Date.parse(b.cita.fecha_cita)
      || a.paciente.nombre_completo.localeCompare(b.paciente.nombre_completo, 'es'));
  const manana = sumarDias(hoy, 1);
  return {
    hoy: todas.filter((c) => c.dia === hoy),
    manana: todas.filter((c) => c.dia === manana),
    despues: todas.filter((c) => c.dia > manana),
  };
}

/** Citas de hoy y de mañana que faltan por recordar: sin aviso abierto y con un teléfono válido. */
export function recordatoriosPendientes(pacientes: PacienteResumen[], dia: string): number {
  const { hoy, manana } = agenda(pacientes, dia);
  return [...hoy, ...manana].filter((c) => !c.cita.notificacion_enviada && numeroWhatsApp(c.paciente.telefono)).length;
}
