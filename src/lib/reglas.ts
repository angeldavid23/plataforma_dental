import type { Antecedentes, DienteEstado, Dientes, PacienteResumen, Trazo, Tratamiento } from '../datos/tipos';

const redondear = (n: number) => Math.round(n * 100) / 100;

/** Conserva lo ya abonado cuando cambia el costo de un tratamiento. */
export function calcularSaldo(actual: Pick<Tratamiento, 'costo_total' | 'saldo_pendiente'>, nuevoCosto: number): number {
  const abonado = redondear(actual.costo_total - actual.saldo_pendiente);
  if (nuevoCosto < abonado) {
    throw new Error(`El costo no puede ser menor a lo que el paciente ya abonó (${quetzales(abonado)}).`);
  }
  return redondear(nuevoCosto - abonado);
}

export function validarAbono(monto: number, saldo: number): string | null {
  if (!Number.isFinite(monto) || monto <= 0) return 'Escribe un monto mayor que cero.';
  if (redondear(monto) !== monto) return 'Usa como máximo dos decimales.';
  if (monto > saldo) return `El abono no puede pasar del saldo (${quetzales(saldo)}).`;
  return null;
}

export const DIENTE_NUEVO: DienteEstado = { condicion: 'sano', completado: false, notas: '', strokes: [] };

interface FilaDiente {
  estado: unknown;
  notas?: string | null;
  strokes?: unknown;
}

/** `estado` guarda JSON en texto; los registros antiguos guardan solo la palabra. */
export function leerDiente(fila: FilaDiente): DienteEstado {
  let info: unknown = fila.estado;
  if (typeof info === 'string') {
    try {
      info = JSON.parse(info);
    } catch {
      info = { condicion: info };
    }
  }
  const datos = (info && typeof info === 'object' ? info : {}) as Partial<DienteEstado>;
  const trazos = Array.isArray(datos.strokes) ? datos.strokes : fila.strokes;
  return {
    condicion: datos.condicion || 'sano',
    completado: Boolean(datos.completado),
    notas: fila.notas ?? '',
    strokes: Array.isArray(trazos) ? (trazos as Trazo[]) : [],
  };
}

export function escribirEstado(d: DienteEstado): string {
  return JSON.stringify({ condicion: d.condicion, completado: d.completado, strokes: d.strokes });
}

/** Solo toca los dientes que cambiaron, para no borrar y reescribir todo el odontograma. */
export function planOdontograma(antes: Dientes, ahora: Dientes) {
  const ids = Object.keys(ahora);
  return {
    insertar: ids.filter((id) => !antes[id]),
    actualizar: ids.filter((id) => antes[id] && JSON.stringify(antes[id]) !== JSON.stringify(ahora[id])),
    eliminar: Object.keys(antes).filter((id) => !ahora[id]),
  };
}

const simplificar = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export const saldoTotal = (p: Pick<PacienteResumen, 'tratamientos'>) =>
  redondear(p.tratamientos.reduce((s, t) => s + Number(t.saldo_pendiente || 0), 0));

export function filtrarPacientes<T extends PacienteResumen>(lista: T[], busqueda: string, soloConSaldo: boolean): T[] {
  const termino = simplificar(busqueda);
  const digitos = /^[\d\s-]+$/.test(termino) ? termino.replace(/\D/g, '') : '';
  return lista.filter((p) => {
    if (soloConSaldo && saldoTotal(p) <= 0) return false;
    if (!termino) return true;
    if (digitos) return (p.telefono ?? '').replace(/\D/g, '').includes(digitos);
    return simplificar(p.nombre_completo ?? '').includes(termino);
  });
}

export function quetzales(n: number): string {
  return `Q${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fechaCorta(valor: string): string {
  const texto = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? `${valor}T00:00` : valor.replace(' ', 'T');
  const fecha = new Date(texto);
  return Number.isNaN(fecha.getTime())
    ? 'Sin fecha'
    : fecha.toLocaleDateString('es-GT', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Condiciones que conviene ver antes de atender; salen como alerta en el expediente. */
export const CONDICIONES_ALERTA: [id: string, etiqueta: string][] = [
  ['alergia_anestesicos', 'Alergia a anestésicos'],
  ['alergia_antibioticos', 'Alergia a antibióticos'],
  ['otras_alergias', 'Otras alergias'],
  ['sangramiento_excesivo', 'Sangramiento excesivo'],
  ['cardiacos', 'Problemas cardíacos'],
  ['presion_alta', 'Presión alta'],
  ['presion_baja', 'Presión baja'],
  ['circulatorios', 'Problemas circulatorios'],
  ['epilepsia', 'Epilepsia'],
  ['asma', 'Asma'],
  ['anemia', 'Anemia'],
  ['fiebre_reumatica', 'Fiebre reumática'],
];

export const OTRAS_CONDICIONES: [id: string, etiqueta: string][] = [
  ['examen_fisico', 'Examen físico'], ['nerviosos', 'Problemas nerviosos'], ['radiacion', 'Radiación'],
  ['region_auditiva', 'Región auditiva'], ['encias_sangrantes', 'Encías sangrantes'],
  ['empaque_alimenticio', 'Empaque alimenticio'], ['fluor', 'Flúor'], ['vitalidad_pulpar', 'Vitalidad pulpar'],
  ['amigdalectomia', 'Amigdalectomía'], ['amigdalitis', 'Amigdalitis'], ['adenoides', 'Adenoides'],
  ['artritis', 'Artritis'], ['encefalitis', 'Encefalitis'], ['viruela', 'Viruela'], ['sinusitis', 'Sinusitis'],
  ['tumores', 'Tumores'], ['mastoiditis', 'Mastoiditis'], ['otitis', 'Otitis'], ['paperas', 'Paperas'],
  ['nefrosis', 'Nefrosis'], ['escarlatina', 'Escarlatina'], ['tifoidea', 'Tifoidea'],
  ['tuberculosis', 'Tuberculosis'], ['sifilis', 'Sífilis'],
];

export const alertasMedicas = (a: Antecedentes) =>
  CONDICIONES_ALERTA.filter(([id]) => a.historiaMedica[id] === true).map(([, etiqueta]) => etiqueta);

/** Evita fallas con expedientes incompletos sin perder campos que estas pantallas no muestran. */
export function completarAntecedentes(crudo: unknown): Antecedentes {
  const a = (crudo && typeof crudo === 'object' ? crudo : {}) as Partial<Antecedentes>;
  return {
    ...a,
    infoGeneral: { ...a.infoGeneral },
    historiaDental: { ...a.historiaDental },
    historiaMedica: { ...a.historiaMedica },
  };
}
