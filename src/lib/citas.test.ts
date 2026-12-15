import { describe, expect, it } from 'vitest';
import type { Cita, PacienteResumen } from '../datos/tipos';
import {
  agenda, diaDeHoy, enlaceWhatsApp, horaHablada, mensajeRecordatorio, numeroWhatsApp, proximaCita,
  recordatoriosPendientes, separarFecha, sumarDias, unirFecha,
} from './citas';

const cita = (dia: string, hora = '16:00', id = dia): Cita => ({
  id, paciente_id: 'p', fecha_cita: unirFecha(dia, hora), motivo: 'Endodoncia', notificacion_enviada: false,
});
const paciente = (nombre: string, ...citas: Cita[]): PacienteResumen => ({
  id: nombre, nombre_completo: nombre, telefono: null, creado_en: '', tratamientos: [], citas,
});

describe('fechas en Guatemala', () => {
  it('no adelanta el día por la noche', () => {
    expect(diaDeHoy(Date.parse('2026-12-16T05:59:00Z'))).toBe('2026-12-15');
    expect(diaDeHoy(Date.parse('2026-12-16T06:00:00Z'))).toBe('2026-12-16');
  });
  it('lee la fecha como la devuelve la base de datos', () => {
    expect(separarFecha('2026-12-17T01:30:00+00:00')).toEqual({ dia: '2026-12-16', hora: '19:30' });
    expect(separarFecha(unirFecha('2026-12-16', '16:00'))).toEqual({ dia: '2026-12-16', hora: '16:00' });
  });
  it('cambia de mes y de año', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29');
  });
  it('dice la hora como se habla', () => {
    expect(horaHablada('16:00')).toBe('las 4 de la tarde');
    expect(horaHablada('13:30')).toBe('la 1:30 de la tarde');
    expect(horaHablada('12:00')).toBe('las 12 del mediodía');
    expect(horaHablada('08:05')).toBe('las 8:05 de la mañana');
    expect(horaHablada('19:00')).toBe('las 7 de la noche');
  });
});

describe('WhatsApp', () => {
  it('acepta teléfonos de Guatemala como suelen escribirse', () => {
    for (const t of ['5550-0101', '5550 0101', '+502 5550-0101', '50255500101', '0050255500101']) {
      expect(numeroWhatsApp(t)).toBe('50255500101');
    }
  });
  it('rechaza teléfonos incompletos, dobles o vacíos', () => {
    for (const t of [null, '', '5550-010', '5550-0101 / 5550-0102', '+1 555 123 4567', '15550101']) {
      expect(numeroWhatsApp(t)).toBeNull();
    }
  });
  it('escribe el mensaje sin revelar el motivo', () => {
    const m = mensajeRecordatorio(' Ana  Ejemplo', cita('2026-12-16'), '2026-12-15');
    expect(m).toBe('Hola, Ana. Le recordamos que mañana, miércoles 16 de diciembre, tiene su cita en Clínica Dental. '
      + 'Puede acercarse a partir de las 4 de la tarde. Si no puede asistir, por favor avísenos por este medio.');
    expect(m).not.toContain('Endodoncia');
    expect(mensajeRecordatorio('Ana', cita('2026-12-15'), '2026-12-15')).toContain('que hoy, martes');
    expect(mensajeRecordatorio('Ana', cita('2026-12-20'), '2026-12-15')).toContain('que el domingo');
  });
  it('arma el enlace sin romper tildes ni símbolos', () => {
    const url = new URL(enlaceWhatsApp('50255500101', 'Mañana & más'));
    expect(url.pathname).toBe('/50255500101');
    expect(url.searchParams.get('text')).toBe('Mañana & más');
  });
});

describe('agenda', () => {
  it('toma la próxima cita e ignora las pasadas', () => {
    const citas = [cita('2026-12-20'), cita('2026-12-10'), cita('2026-12-16')];
    expect(proximaCita(citas, '2026-12-15')?.id).toBe('2026-12-16');
    expect(proximaCita([cita('2026-12-10')], '2026-12-15')).toBeNull();
    // La cita de hoy sigue visible todo el día, aunque ya haya pasado la hora.
    expect(proximaCita([cita('2026-12-15', '08:00')], '2026-12-15')).not.toBeNull();
  });
  it('separa hoy, mañana y después', () => {
    const a = agenda([
      paciente('Zoe', cita('2026-12-16')), paciente('Ana', cita('2026-12-16')), paciente('Hoy', cita('2026-12-15')),
      paciente('Luego', cita('2026-12-22')), paciente('Nadie'),
    ], '2026-12-15');
    expect(a.hoy.map((c) => c.paciente.id)).toEqual(['Hoy']);
    expect(a.manana.map((c) => c.paciente.id)).toEqual(['Ana', 'Zoe']);
    expect(a.despues.map((c) => c.paciente.id)).toEqual(['Luego']);
  });
  it('cuenta los avisos de hoy y de mañana que se pueden enviar y faltan', () => {
    const con = (telefono: string | null, c: Cita) => ({ ...paciente('x', c), telefono });
    expect(recordatoriosPendientes([
      con('5550-0101', cita('2026-12-16')),
      con('5550-0102', { ...cita('2026-12-16'), notificacion_enviada: true }),
      con(null, cita('2026-12-16')),
      con('5550-0103', cita('2026-12-15')),
      con('5550-0105', { ...cita('2026-12-15'), notificacion_enviada: true }),
      con('5550-0104', cita('2026-12-17')),
    ], '2026-12-15')).toBe(2);
  });
});
