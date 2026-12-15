import { lazy, Suspense, useState } from 'react';
import type { DienteEstado, Dientes } from '../datos/tipos';
import { DIENTE_NUEVO } from '../lib/reglas';

const Lienzo = lazy(() => import('./Lienzo'));

const CUADRANTES: Record<string, string> = {
  sup_der: 'superior derecha', sup_izq: 'superior izquierda', inf_der: 'inferior derecha', inf_izq: 'inferior izquierda',
};

const serie = (piezas: string, cuadrante: string) => piezas.split(' ').map((p) => `${p}_${cuadrante}`);

// Los identificadores son los que ya están guardados en la base de datos.
const DENTICIONES = {
  permanente: [
    [serie('1 2 3 4 5 6 7 8', 'sup_der'), serie('9 10 11 12 13 14 15 16', 'sup_izq')],
    [serie('8 7 6 5 4 3 2 1', 'inf_der'), serie('1 2 3 4 5 6 7 8', 'inf_izq')],
  ],
  temporal: [
    [serie('a b c d e', 'sup_der'), serie('f g h i j', 'sup_izq')],
    [serie('e d c b a', 'inf_der'), serie('a b c d', 'inf_izq')],
  ],
};
type Denticion = keyof typeof DENTICIONES;

const ESTADOS = [
  { id: 'sano', nombre: 'Sano', completado: false, fondo: 'bg-menta-fuerte' },
  { id: 'trabajado', nombre: 'Trabajado', completado: true, fondo: 'bg-[#b9cff5]' },
  { id: 'ausente', nombre: 'Ausente o extraído', completado: false, fondo: 'bg-[#cfd5d3]' },
];

const nombrePieza = (id: string) => {
  const [pieza, ...cuadrante] = id.split('_');
  return `Pieza ${pieza.toUpperCase()}, ${CUADRANTES[cuadrante.join('_')] ?? cuadrante.join(' ')}`;
};
const nombreEstado = (d: DienteEstado) =>
  ESTADOS.find((e) => e.id === d.condicion)?.nombre ?? d.condicion[0].toUpperCase() + d.condicion.slice(1);

function Pieza({ id, estado, elegida, onElegir }: { id: string; estado?: DienteEstado; elegida: boolean; onElegir: () => void }) {
  const superior = id.includes('_sup_');
  const fondo = estado ? (ESTADOS.find((e) => e.id === estado.condicion)?.fondo ?? 'bg-rojo-suave') : 'bg-white hover:bg-menta';
  const conDetalle = Boolean(estado && (estado.notas || estado.strokes.length));
  const numero = <span className="text-sm font-semibold">{id.split('_')[0].toUpperCase()}</span>;
  return (
    <button
      type="button"
      onClick={onElegir}
      aria-pressed={elegida}
      aria-label={`${nombrePieza(id)}. ${estado ? nombreEstado(estado) : 'Sin registro'}${conDetalle ? ', con notas o dibujo' : ''}`}
      className={`relative flex w-11 shrink-0 flex-col items-center gap-1 rounded-md px-0.5 py-1.5 lg:w-auto lg:min-w-0 lg:flex-1 ${fondo} ${
        elegida ? 'outline-3 outline-quirofano' : ''
      }`}
    >
      {superior && numero}
      <img src={`/assets/dientes/mini/${id}.webp`} alt="" className={`h-24 w-full object-contain mix-blend-multiply ${estado?.condicion === 'ausente' ? 'opacity-30' : ''}`} />
      {!superior && numero}
      {conDetalle && <span aria-hidden className={`absolute right-1 size-2.5 rounded-full bg-rojo ${superior ? 'top-1' : 'bottom-1'}`} />}
    </button>
  );
}

export function Odontograma({ dientes, onCambio }: { dientes: Dientes; onCambio: (d: Dientes) => void }) {
  const [denticion, setDenticion] = useState<Denticion>('permanente');
  const [elegido, setElegido] = useState<string | null>(null);
  const actual = elegido ? (dientes[elegido] ?? DIENTE_NUEVO) : null;

  const cambiar = (c: Partial<DienteEstado>) => {
    if (elegido && actual) onCambio({ ...dientes, [elegido]: { ...actual, ...c } });
  };
  const quitar = () => {
    if (!elegido) return;
    const resto = { ...dientes };
    delete resto[elegido];
    onCambio(resto);
  };
  const registrados = (d: Denticion) => DENTICIONES[d].flat(2).filter((id) => dientes[id]).length;

  return (
    <div className="space-y-5">
      <section className="panel px-3 py-5 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Dentición" className="flex flex-wrap gap-2">
            {(['permanente', 'temporal'] as const).map((d) => (
              <button key={d} type="button" aria-pressed={denticion === d} onClick={() => { setDenticion(d); setElegido(null); }}
                className={`btn ${denticion === d ? 'btn-principal' : 'btn-borde'}`}>
                {d === 'permanente' ? 'Permanentes' : 'De leche'} ({registrados(d)})
              </button>
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            {ESTADOS.map((e) => (
              <li key={e.id} className="flex items-center gap-2">
                <span aria-hidden className={`size-4 rounded ${e.fondo}`} /> {e.nombre}
              </li>
            ))}
            <li className="flex items-center gap-2"><span aria-hidden className="size-2.5 rounded-full bg-rojo" /> Con notas o dibujo</li>
          </ul>
        </div>
        <div className="overflow-x-auto px-1 pb-2">
          <div className={`space-y-4 py-1 max-lg:w-max ${denticion === 'temporal' ? 'mx-auto lg:max-w-2xl' : ''}`}>
            {DENTICIONES[denticion].map((arcada, i) => (
              <div key={i} className="flex gap-5">
                {arcada.map((cuadrante) => (
                  <div key={cuadrante[0]} className="flex gap-0.5 lg:flex-1">
                    {cuadrante.map((id) => (
                      <Pieza key={id} id={id} estado={dientes[id]} elegida={elegido === id} onElegir={() => setElegido(id)} />
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-2 text-sm text-tinta-suave lg:hidden">Desliza hacia los lados para ver todas las piezas.</p>
      </section>

      {elegido && actual ? (
        <section className="panel px-4 py-5 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold">{nombrePieza(elegido)}</h3>
            {dientes[elegido] && <button type="button" onClick={quitar} className="btn-texto min-h-11">Quitar registro de esta pieza</button>}
          </div>
          <div className="mb-5 grid gap-5 md:grid-cols-2">
            <div>
              <p className="mb-2 font-semibold">Estado</p>
              <div className="flex flex-wrap gap-2">
                {ESTADOS.map((e) => {
                  const activo = Boolean(dientes[elegido]) && actual.condicion === e.id;
                  return (
                    <button key={e.id} type="button" aria-pressed={activo} onClick={() => cambiar({ condicion: e.id, completado: e.completado })}
                      className={`btn ${activo ? 'btn-principal' : 'btn-borde'}`}>
                      {e.nombre}
                    </button>
                  );
                })}
              </div>
              {!ESTADOS.some((e) => e.id === actual.condicion) && (
                <p className="mt-2 text-tinta-suave">Registrado antes como «{nombreEstado(actual)}».</p>
              )}
            </div>
            <label className="block">
              <span className="mb-1 block font-semibold">Notas</span>
              <textarea className="campo" rows={3} value={actual.notas} onChange={(e) => cambiar({ notas: e.target.value })}
                placeholder="Diagnóstico, observaciones o evolución" />
            </label>
          </div>
          <p className="mb-2 font-semibold">Dibujo</p>
          <Suspense fallback={<p className="py-16 text-center text-tinta-suave">Cargando lienzo…</p>}>
            <Lienzo key={elegido} diente={elegido} trazos={actual.strokes} onCambio={(strokes) => cambiar({ strokes })} />
          </Suspense>
        </section>
      ) : (
        <p className="panel px-5 py-10 text-center text-lg">Elige una pieza para anotar su estado, escribir notas o dibujar.</p>
      )}
    </div>
  );
}
