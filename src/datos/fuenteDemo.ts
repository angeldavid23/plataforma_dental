import { calcularSaldo, completarAntecedentes, validarAbono } from '../lib/reglas';
import { diaDeHoy, sumarDias, unirFecha } from '../lib/citas';
import type { Abono, Cita, Dientes, Expediente, FuenteDatos, Trazo, Tratamiento } from './tipos';

const haceDias = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

/** Círculo alrededor de una zona, como lo marcaría el dentista. */
const marca = (id: string, x: number, y: number, r: number, color = '#EF4444'): Trazo => ({
  id,
  tool: 'pen',
  strokeWidth: 4,
  color,
  points: Array.from({ length: 25 }, (_, i) => (i / 24) * Math.PI * 2).flatMap((a) => [
    x + Math.cos(a) * r,
    y + Math.sin(a) * r * 0.9,
  ]),
});

interface Semilla {
  nombre: string;
  telefono: string;
  dias: number;
  info?: Record<string, string>;
  medica?: Record<string, boolean | string>;
  dientes?: Dientes;
  /** Días que faltan para la próxima cita. */
  citaEn?: number;
  tratamientos: [servicio: string, costo: number, abonos: number[]][];
}

// Personas y teléfonos inventados.
const SEMILLAS: Semilla[] = [
  {
    nombre: 'Lucía Ejemplo Morales',
    telefono: '5550-0101',
    dias: 12,
    citaEn: 1,
    info: { direccion: '4a calle 12-30, zona 1', ciudad: 'Quetzaltenango', fecha_nacimiento: '1991-06-14', ocupacion: 'Maestra' },
    medica: { alergia_anestesicos: true, presion_alta: true, observaciones: 'Usar anestésico sin vasoconstrictor.' },
    dientes: {
      '3_sup_der': { condicion: 'sano', completado: false, notas: 'Caries oclusal. Programar resina.', strokes: [marca('d1', 548, 265, 38)] },
      '14_sup_izq': { condicion: 'trabajado', completado: true, notas: 'Corona de zirconio colocada.', strokes: [marca('d2', 550, 255, 42, '#3B82F6')] },
      '8_inf_izq': { condicion: 'ausente', completado: false, notas: 'Extracción previa.', strokes: [] },
    },
    tratamientos: [['Corona de zirconio', 3200, [1000, 800]], ['Resina pieza 3', 450, []]],
  },
  { nombre: 'Marco Prueba Castillo', telefono: '5550-0102', dias: 26, citaEn: 1, medica: { asma: true }, tratamientos: [['Ortodoncia', 9500, [2500, 750, 750]]] },
  { nombre: 'Elena Muestra Xicará', telefono: '5550-0103', dias: 31, tratamientos: [['Limpieza dental', 350, [350]]] },
  { nombre: 'Julio Ficticio Barrios', telefono: '5550-0104', dias: 39, citaEn: 6, tratamientos: [['Prótesis parcial superior', 4800, [2400]]] },
  { nombre: 'Rosa Demo Aguilar', telefono: '5550-0105', dias: 48, tratamientos: [['Endodoncia', 1800, [900, 900]]] },
  { nombre: 'Iván Simulado Tzoc', telefono: '5550-0106', dias: 60, citaEn: 0, tratamientos: [['Extracción de cordal', 650, [300]]] },
];

/** Vive solo en la memoria del navegador: al recargar vuelve al inicio. */
export function crearFuenteDemo(): FuenteDatos {
  let contador = 0;
  const nuevoId = () => `demo-${++contador}`;
  const pacientes: Expediente[] = [];
  const abonos: Abono[] = [];

  for (const s of SEMILLAS) {
    const id = nuevoId();
    const tratamientos = s.tratamientos.map(([servicio, costo, pagos]): Tratamiento => {
      const t = nuevoId();
      pagos.forEach((monto, i) => {
        abonos.push({ id: nuevoId(), tratamiento_id: t, monto, fecha_pago: haceDias(s.dias - i * 5) });
      });
      return {
        id: t, paciente_id: id, nombre_servicio: servicio, costo_total: costo,
        saldo_pendiente: costo - pagos.reduce((a, b) => a + b, 0),
      };
    });
    pacientes.push({
      id, nombre_completo: s.nombre, telefono: s.telefono, creado_en: haceDias(s.dias), tratamientos,
      antecedentes: completarAntecedentes({ infoGeneral: s.info, historiaMedica: s.medica }),
      dientes: s.dientes ?? {},
      citas: s.citaEn === undefined ? [] : [{
        id: nuevoId(), paciente_id: id, fecha_cita: unirFecha(sumarDias(diaDeHoy(), s.citaEn), '16:00'),
        motivo: s.tratamientos[0][0], notificacion_enviada: false,
      }],
    });
  }

  const paciente = (id: string) => {
    const p = pacientes.find((x) => x.id === id);
    if (!p) throw new Error('Este paciente no existe. La demo se reinicia al recargar la página.');
    return p;
  };
  const tratamiento = (id: string) => {
    const t = pacientes.flatMap((p) => p.tratamientos).find((x) => x.id === id);
    if (!t) throw new Error('Este tratamiento no existe.');
    return t;
  };

  const cita = (id: string): Cita => {
    const c = pacientes.flatMap((p) => p.citas).find((x) => x.id === id);
    if (!c) throw new Error('Esta cita ya no existe.');
    return c;
  };

  return {
    listarPacientes: async () => structuredClone(pacientes),
    obtenerExpediente: async (id) => structuredClone(paciente(id)),
    async crearPaciente(nombre, telefono) {
      const id = nuevoId();
      pacientes.unshift({
        id, nombre_completo: nombre, telefono, creado_en: new Date().toISOString(),
        tratamientos: [], citas: [], antecedentes: completarAntecedentes(null), dientes: {},
      });
      return id;
    },
    async guardarExpediente(id, c) {
      Object.assign(paciente(id), structuredClone({
        nombre_completo: c.nombre, telefono: c.telefono, antecedentes: c.antecedentes, dientes: c.dientes,
      }));
    },
    async crearTratamiento(pacienteId, { servicio, costo }) {
      paciente(pacienteId).tratamientos.push({
        id: nuevoId(), paciente_id: pacienteId, nombre_servicio: servicio, costo_total: costo, saldo_pendiente: costo,
      });
    },
    async editarTratamiento(id, { servicio, costo }) {
      const t = tratamiento(id);
      const saldo = calcularSaldo(t, costo);
      Object.assign(t, { nombre_servicio: servicio, costo_total: costo, saldo_pendiente: saldo });
    },
    listarAbonos: async (id) =>
      abonos.filter((a) => a.tratamiento_id === id).sort((a, b) => b.fecha_pago.localeCompare(a.fecha_pago)),
    async registrarAbono(id, monto) {
      const t = tratamiento(id);
      const problema = validarAbono(monto, t.saldo_pendiente);
      if (problema) throw new Error(problema);
      abonos.push({ id: nuevoId(), tratamiento_id: id, monto, fecha_pago: new Date().toISOString() });
      t.saldo_pendiente = Math.round((t.saldo_pendiente - monto) * 100) / 100;
    },
    async guardarCita(pacienteId, citaId, { dia, hora, motivo }) {
      const datos = { fecha_cita: unirFecha(dia, hora), motivo: motivo || null, notificacion_enviada: false };
      if (citaId) Object.assign(cita(citaId), datos);
      else paciente(pacienteId).citas.push({ id: nuevoId(), paciente_id: pacienteId, ...datos });
    },
    async marcarRecordatorio(citaId) {
      cita(citaId).notificacion_enviada = true;
    },
    async cancelarCita(citaId) {
      const p = paciente(cita(citaId).paciente_id);
      p.citas = p.citas.filter((c) => c.id !== citaId);
    },
  };
}
