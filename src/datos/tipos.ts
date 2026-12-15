export interface Trazo {
  id: string;
  tool: 'pen' | 'eraser';
  strokeWidth: number;
  color: string;
  points: number[];
}

export interface DienteEstado {
  condicion: string;
  completado: boolean;
  notas: string;
  strokes: Trazo[];
}

export type Dientes = Record<string, DienteEstado>;

export interface Antecedentes {
  infoGeneral: Record<string, string>;
  historiaDental: Record<string, unknown>;
  historiaMedica: Record<string, boolean | string>;
}

export interface Tratamiento {
  id: string;
  paciente_id: string;
  nombre_servicio: string;
  costo_total: number;
  saldo_pendiente: number;
}

export interface Abono {
  id: string;
  tratamiento_id: string;
  monto: number;
  fecha_pago: string;
}

export interface Cita {
  id: string;
  paciente_id: string;
  /** Día de la cita y hora desde la que el paciente puede llegar. */
  fecha_cita: string;
  motivo: string | null;
  /** Se marca al abrir el recordatorio en WhatsApp; la app no puede saber si se envió. */
  notificacion_enviada: boolean | null;
}

export interface DatosCita {
  dia: string;
  hora: string;
  motivo: string;
}

export interface PacienteResumen {
  id: string;
  nombre_completo: string;
  telefono: string | null;
  creado_en: string;
  tratamientos: Tratamiento[];
  citas: Cita[];
}

export interface Expediente extends PacienteResumen {
  antecedentes: Antecedentes;
  dientes: Dientes;
}

export interface DatosTratamiento {
  servicio: string;
  costo: number;
}

export interface CambiosExpediente {
  nombre: string;
  telefono: string;
  antecedentes: Antecedentes;
  dientesAntes: Dientes;
  dientes: Dientes;
}

/** Todo lo que las pantallas leen o guardan. La demo y la clínica real lo implementan por separado. */
export interface FuenteDatos {
  listarPacientes(): Promise<PacienteResumen[]>;
  obtenerExpediente(id: string): Promise<Expediente>;
  crearPaciente(nombre: string, telefono: string): Promise<string>;
  guardarExpediente(id: string, cambios: CambiosExpediente): Promise<void>;
  crearTratamiento(pacienteId: string, datos: DatosTratamiento): Promise<void>;
  editarTratamiento(id: string, datos: DatosTratamiento): Promise<void>;
  listarAbonos(tratamientoId: string): Promise<Abono[]>;
  registrarAbono(tratamientoId: string, monto: number): Promise<void>;
  /** Con `citaId` cambia esa cita; sin él, crea una. Al cambiar el día o la hora hay que recordarla de nuevo. */
  guardarCita(pacienteId: string, citaId: string | null, datos: DatosCita): Promise<void>;
  marcarRecordatorio(citaId: string): Promise<void>;
  cancelarCita(citaId: string): Promise<void>;
}
