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
