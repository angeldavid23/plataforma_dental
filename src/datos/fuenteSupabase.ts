import { supabase } from '../lib/supabase';
import {
  calcularSaldo, completarAntecedentes, escribirEstado, leerDiente, planOdontograma, validarAbono,
} from '../lib/reglas';
import { unirFecha } from '../lib/citas';
import type { Abono, Dientes, Expediente, FuenteDatos, PacienteResumen } from './tipos';

interface Respuesta<T> {
  data: T | null;
  error: { message: string } | null;
}

type FilaPaciente = Omit<Expediente, 'dientes' | 'antecedentes'> & {
  antecedentes: unknown;
  odontograma: { numero_diente: string; estado: unknown; notas: string | null; strokes?: unknown }[] | null;
};

async function pedir<T>(consulta: PromiseLike<Respuesta<T>>): Promise<T> {
  const { data, error } = await consulta;
  if (error) {
    console.error(error);
    throw new Error(
      /fetch|network/i.test(error.message)
        ? 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.'
        : `El servidor no pudo completar la operación: ${error.message}`,
    );
  }
  return data as T;
}

/** Con las reglas de acceso, una edición sin permiso no da error: simplemente no toca ninguna fila. */
async function pedirCambio(consulta: PromiseLike<Respuesta<unknown[]>>) {
  const filas = await pedir(consulta);
  if (!filas?.length) throw new Error('No se guardó el cambio: el registro ya no existe o tu cuenta no tiene permiso.');
}

const tratamientoActual = (id: string) =>
  pedir<{ costo_total: number; saldo_pendiente: number }>(
    supabase.from('tratamientos').select('costo_total, saldo_pendiente').eq('id', id).single(),
  );

export const fuenteSupabase: FuenteDatos = {
  async listarPacientes() {
    return pedir<PacienteResumen[]>(
      supabase
        .from('pacientes')
        .select('id, nombre_completo, telefono, creado_en, tratamientos (*), citas (*)')
        .order('creado_en', { ascending: false }),
    );
  },

  async obtenerExpediente(id) {
    const fila = await pedir<FilaPaciente>(
      supabase.from('pacientes').select('*, tratamientos (*), citas (*), odontograma (*)').eq('id', id).maybeSingle(),
    );
    if (!fila) throw new Error('Este paciente no existe.');
    const { odontograma, ...paciente } = fila;
    const dientes: Dientes = {};
    for (const d of odontograma ?? []) dientes[d.numero_diente] = leerDiente(d);
    return { ...paciente, antecedentes: completarAntecedentes(paciente.antecedentes), dientes };
  },

  async crearPaciente(nombre, telefono) {
    const fila = await pedir<{ id: string }>(
      supabase
        .from('pacientes')
        .insert({ nombre_completo: nombre, telefono, antecedentes: completarAntecedentes(null) })
        .select('id')
        .single(),
    );
    return fila.id;
  },

  async guardarExpediente(id, c) {
    await pedirCambio(
      supabase
        .from('pacientes')
        .update({ nombre_completo: c.nombre, telefono: c.telefono, antecedentes: c.antecedentes })
        .eq('id', id)
        .select('id'),
    );
    const plan = planOdontograma(c.dientesAntes, c.dientes);
    const columnas = (n: string) => ({ estado: escribirEstado(c.dientes[n]), notas: c.dientes[n].notas });
    for (const n of plan.actualizar) {
      await pedirCambio(
        supabase.from('odontograma').update(columnas(n)).eq('paciente_id', id).eq('numero_diente', n).select('id'),
      );
    }
    if (plan.insertar.length) {
      await pedir(
        supabase
          .from('odontograma')
          .insert(plan.insertar.map((n) => ({ paciente_id: id, numero_diente: n, ...columnas(n) }))),
      );
    }
    // Se borra al final: si algo falla antes, no se pierde ningún registro.
    if (plan.eliminar.length) {
      await pedir(supabase.from('odontograma').delete().eq('paciente_id', id).in('numero_diente', plan.eliminar));
    }
  },

  async crearTratamiento(pacienteId, { servicio, costo }) {
    await pedir(
      supabase.from('tratamientos').insert({
        paciente_id: pacienteId, nombre_servicio: servicio, costo_total: costo, saldo_pendiente: costo,
      }),
    );
  },

  async editarTratamiento(id, { servicio, costo }) {
    const saldo = calcularSaldo(await tratamientoActual(id), costo);
    await pedirCambio(
      supabase
        .from('tratamientos')
        .update({ nombre_servicio: servicio, costo_total: costo, saldo_pendiente: saldo })
        .eq('id', id)
        .select('id'),
    );
  },

  async listarAbonos(tratamientoId) {
    return pedir<Abono[]>(
      supabase
        .from('abonos')
        .select('id, tratamiento_id, monto, fecha_pago')
        .eq('tratamiento_id', tratamientoId)
        .order('fecha_pago', { ascending: false }),
    );
  },

  async registrarAbono(tratamientoId, monto) {
    const problema = validarAbono(monto, (await tratamientoActual(tratamientoId)).saldo_pendiente);
    if (problema) throw new Error(problema);
    // La base de datos descuenta el saldo del tratamiento al recibir el abono.
    await pedir(supabase.from('abonos').insert({ tratamiento_id: tratamientoId, monto }));
  },

  async guardarCita(pacienteId, citaId, { dia, hora, motivo }) {
    const fila = { fecha_cita: unirFecha(dia, hora), motivo: motivo || null, notificacion_enviada: false };
    if (citaId) await pedirCambio(supabase.from('citas').update(fila).eq('id', citaId).select('id'));
    else await pedir(supabase.from('citas').insert({ paciente_id: pacienteId, ...fila }));
  },

  async marcarRecordatorio(citaId) {
    await pedirCambio(supabase.from('citas').update({ notificacion_enviada: true }).eq('id', citaId).select('id'));
  },

  async cancelarCita(citaId) {
    await pedirCambio(supabase.from('citas').delete().eq('id', citaId).select('id'));
  },
};
