import { expect, it } from 'vitest';
import { crearFuenteDemo } from './fuenteDemo';

it('edita un solo tratamiento y descuenta los abonos', async () => {
  const f = crearFuenteDemo();
  const [p] = await f.listarPacientes();
  const [uno, dos] = p.tratamientos;
  await f.editarTratamiento(dos.id, { servicio: 'Resina doble', costo: 900 });
  await f.registrarAbono(dos.id, 100.5);
  const e = await f.obtenerExpediente(p.id);
  expect(e.tratamientos[0]).toEqual(uno);
  expect(e.tratamientos[1]).toMatchObject({ nombre_servicio: 'Resina doble', saldo_pendiente: 799.5 });
  expect(await f.listarAbonos(dos.id)).toHaveLength(1);
  await expect(f.registrarAbono(dos.id, 5000)).rejects.toThrow('saldo');
});

it('guarda el nombre y cada demo empieza limpia', async () => {
  const f = crearFuenteDemo();
  const id = await f.crearPaciente('Nuevo', '');
  const e = await f.obtenerExpediente(id);
  await f.guardarExpediente(id, {
    nombre: 'Corregido', telefono: '1', antecedentes: e.antecedentes, dientesAntes: {}, dientes: {},
  });
  expect((await f.obtenerExpediente(id)).nombre_completo).toBe('Corregido');
  expect(await crearFuenteDemo().listarPacientes()).toHaveLength(6);
});

it('programa, cambia, recuerda y cancela una cita', async () => {
  const f = crearFuenteDemo();
  const id = await f.crearPaciente('Nuevo', '');
  const citas = async () => (await f.obtenerExpediente(id)).citas;
  await f.guardarCita(id, null, { dia: '2030-01-10', hora: '16:00', motivo: '' });
  const [c] = await citas();
  expect(c).toMatchObject({ fecha_cita: '2030-01-10T16:00:00-06:00', motivo: null, notificacion_enviada: false });
  await f.marcarRecordatorio(c.id);
  expect((await citas())[0].notificacion_enviada).toBe(true);
  // Si cambia el día, el paciente necesita otro aviso.
  await f.guardarCita(id, c.id, { dia: '2030-01-12', hora: '17:00', motivo: 'Control' });
  expect(await citas()).toMatchObject([{ id: c.id, motivo: 'Control', notificacion_enviada: false }]);
  await f.cancelarCita(c.id);
  expect(await citas()).toEqual([]);
});
