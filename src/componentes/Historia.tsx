import type { Antecedentes } from '../datos/tipos';
import { CONDICIONES_ALERTA, OTRAS_CONDICIONES } from '../lib/reglas';

const DENTAL: [id: string, etiqueta: string][] = [
  ['primera_visita', 'Es su primera visita al dentista'],
  ['satisfactoria', 'Su experiencia anterior fue satisfactoria'],
  ['anestesia_local', 'Le han puesto anestesia local'],
  ['radiografias', 'Le han tomado radiografías'],
  ['higiene_oral', 'Recibió instrucciones de higiene oral'],
  ['visitas_periodicas', 'Hace visitas periódicas'],
  ['hubo_problema', 'Tuvo algún problema en visitas anteriores'],
];

type Seccion = 'historiaDental' | 'historiaMedica';

export function Historia({ valor, onCambio }: { valor: Antecedentes; onCambio: (a: Antecedentes) => void }) {
  const poner = (seccion: Seccion, id: string, v: boolean | string) =>
    onCambio({ ...valor, [seccion]: { ...valor[seccion], [id]: v } });

  const grupo = (titulo: string, ayuda: string, seccion: Seccion, opciones: [string, string][]) => (
    <fieldset className="panel px-4 py-5 sm:px-6">
      <legend className="float-left w-full text-xl font-bold">{titulo}</legend>
      <p className="clear-left mb-3 text-tinta-suave">{ayuda}</p>
      <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
        {opciones.map(([id, etiqueta]) => (
          <label key={id} className="flex min-h-11 items-center gap-3 py-1">
            <input type="checkbox" className="size-5 shrink-0 accent-quirofano" checked={valor[seccion][id] === true}
              onChange={(e) => poner(seccion, id, e.target.checked)} />
            {etiqueta}
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="space-y-5">
      {grupo('Alergias y condiciones de cuidado', 'Lo que marques aquí aparecerá como alerta junto al nombre del paciente.', 'historiaMedica', CONDICIONES_ALERTA)}
      {grupo('Historia dental', 'Marca lo que corresponda.', 'historiaDental', DENTAL)}
      {grupo('Otros antecedentes médicos', 'Marca lo que el paciente tenga o haya tenido.', 'historiaMedica', OTRAS_CONDICIONES)}
      <label className="block">
        <span className="mb-1 block font-semibold">Observaciones</span>
        <textarea className="campo" rows={4} value={String(valor.historiaMedica.observaciones ?? '')}
          onChange={(e) => poner('historiaMedica', 'observaciones', e.target.value)}
          placeholder="Medicamentos, alergias específicas u otros detalles" />
      </label>
    </div>
  );
}
