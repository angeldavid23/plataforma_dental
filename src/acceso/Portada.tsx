import type { ReactNode } from 'react';
import { Derechos } from '../componentes/Derechos';

const SUPERIOR = ['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => `${n}_sup_der`)
  .concat(['9', '10', '11', '12', '13', '14', '15', '16'].map((n) => `${n}_sup_izq`));
const INFERIOR = ['8', '7', '6', '5', '4', '3', '2', '1'].map((n) => `${n}_inf_der`)
  .concat(['1', '2', '3', '4', '5', '6', '7', '8'].map((n) => `${n}_inf_izq`));

function Fila({ dientes, alineacion }: { dientes: string[]; alineacion: string }) {
  return (
    <div className={`flex justify-center gap-[0.7%] ${alineacion}`}>
      {dientes.map((d) => (
        <img key={d} src={`/assets/dientes/mini/${d}.webp`} alt="" className="min-w-0 flex-1 object-contain mix-blend-screen invert" />
      ))}
    </div>
  );
}

/** Pantalla de acceso: las piezas del odontograma de la clínica junto al formulario. */
export function Portada({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] lg:grid-cols-[1.15fr_1fr] lg:grid-rows-1">
      <div className="isolate flex flex-col justify-between gap-5 bg-[#0e4f47] px-5 py-5 text-white sm:px-8 lg:p-12">
        <p className="flex items-center gap-2.5 text-xl font-bold">
          <img src="/favicon.svg" alt="" className="size-9" /> Clínica Dental
        </p>
        <div aria-hidden className="mx-auto w-full max-w-2xl space-y-[3%] max-lg:hidden">
          <Fila dientes={SUPERIOR} alineacion="items-end" />
          <Fila dientes={INFERIOR} alineacion="items-start" />
        </div>
        <div aria-hidden className="w-full lg:hidden">
          <Fila dientes={SUPERIOR} alineacion="items-end" />
        </div>
        <Derechos className="max-lg:hidden" />
      </div>
      <main className="flex items-start justify-center px-5 py-9 lg:items-center">
        <div className="w-full max-w-sm">
          <h1 className="mb-6 text-3xl font-bold">{titulo}</h1>
          {children}
        </div>
      </main>
      <footer className="bg-[#0e4f47] px-5 py-6 sm:px-8 lg:hidden">
        <Derechos />
      </footer>
    </div>
  );
}
