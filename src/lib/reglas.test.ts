import { describe, expect, it } from 'vitest';
import {
  alertasMedicas, calcularSaldo, completarAntecedentes, escribirEstado, fechaCorta, filtrarPacientes, leerDiente,
  planOdontograma, quetzales, validarAbono,
} from './reglas';
import type { DienteEstado, PacienteResumen } from '../datos/tipos';

const diente = (p: Partial<DienteEstado> = {}): DienteEstado => ({
  condicion: 'sano', completado: false, notas: '', strokes: [], ...p,
});

describe('saldo y abonos', () => {
  it('conserva lo abonado al cambiar el costo', () => {
    expect(calcularSaldo({ costo_total: 1000, saldo_pendiente: 400 }, 1500)).toBe(900);
    expect(calcularSaldo({ costo_total: 1000, saldo_pendiente: 400 }, 600)).toBe(0);
  });
  it('rechaza un costo menor a lo abonado', () => {
    expect(() => calcularSaldo({ costo_total: 1000, saldo_pendiente: 400 }, 599)).toThrow('Q600.00');
  });
  it('no arrastra errores de decimales', () => {
    expect(calcularSaldo({ costo_total: 0.3, saldo_pendiente: 0.1 }, 0.3)).toBe(0.1);
  });
  it('valida el monto', () => {
    expect(validarAbono(100, 100)).toBeNull();
    expect(validarAbono(19.99, 100)).toBeNull();
    for (const m of [0, -1, NaN, 100.01, 1.005]) expect(validarAbono(m, 100)).not.toBeNull();
  });
});

describe('odontograma', () => {
  it('lee el formato nuevo, el antiguo y el dañado', () => {
    const d = diente({ condicion: 'trabajado', completado: true, notas: 'ok' });
    expect(leerDiente({ estado: escribirEstado(d), notas: 'ok' })).toEqual(d);
    expect(leerDiente({ estado: 'caries', notas: null })).toEqual(diente({ condicion: 'caries' }));
    expect(leerDiente({ estado: 'null' })).toEqual(diente());
    expect(leerDiente({ estado: { condicion: 'ausente' } }).condicion).toBe('ausente');
  });
  it('solo toca los dientes que cambiaron', () => {
    const antes = { a: diente(), b: diente(), c: diente() };
    const ahora = { a: diente(), b: diente({ notas: 'x' }), d: diente() };
    expect(planOdontograma(antes, ahora)).toEqual({ insertar: ['d'], actualizar: ['b'], eliminar: ['c'] });
  });
});

describe('pacientes', () => {
  const p = (nombre_completo: string, telefono: string | null, saldo: number): PacienteResumen => ({
    id: nombre_completo, nombre_completo, telefono, creado_en: '',
    tratamientos: [{ id: '1', paciente_id: '1', nombre_servicio: 's', costo_total: 10, saldo_pendiente: saldo }],
    citas: [],
  });
  const lista = [p('José Pérez', '5555-0101', 5), p('Ana Ruiz', null, 0)];

  it('busca sin importar tildes, guiones ni teléfonos vacíos', () => {
    expect(filtrarPacientes(lista, 'jose per', false)).toHaveLength(1);
    expect(filtrarPacientes(lista, '55550101', false)).toHaveLength(1);
    expect(filtrarPacientes(lista, '5555 01', false)).toHaveLength(1);
    expect(filtrarPacientes(lista, '', false)).toHaveLength(2);
  });
  it('filtra por saldo', () => {
    expect(filtrarPacientes(lista, '', true).map((x) => x.id)).toEqual(['José Pérez']);
  });
  it('completa antecedentes sin perder datos', () => {
    const a = completarAntecedentes({ infoGeneral: { ciudad: 'Cobán' }, historiaMedica: { asma: true, fluor: true }, extra: 1 });
    expect(a).toMatchObject({ infoGeneral: { ciudad: 'Cobán' }, historiaDental: {}, extra: 1 });
    expect(alertasMedicas(a)).toEqual(['Asma']);
    expect(alertasMedicas(completarAntecedentes(null))).toEqual([]);
  });
  it('da formato a dinero y fechas', () => {
    expect(quetzales(10112.5)).toBe('Q10,112.50');
    expect(fechaCorta('2026-03-05')).toContain('5');
    expect(fechaCorta('nada')).toBe('Sin fecha');
  });
});
