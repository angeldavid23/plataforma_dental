import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useClinica } from '../datos/contexto';
import { Derechos } from './Derechos';

export function Marco({ acciones, aviso, children }: { acciones: ReactNode; aviso?: ReactNode; children: ReactNode }) {
  const { base } = useClinica();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-quirofano text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 sm:px-6">
          <Link to={base || '/'} className="flex min-h-11 items-center gap-2.5 text-lg font-bold">
            <img src="/favicon.svg" alt="" className="size-8" />
            Clínica Dental
          </Link>
          <div className="flex items-center gap-1">{acciones}</div>
        </div>
      </header>
      {aviso}
      <main className="mx-auto w-full max-w-6xl grow px-4 pb-16 pt-7 sm:px-6 sm:pt-10">{children}</main>
      <footer className="bg-quirofano">
        <Derechos className="mx-auto max-w-6xl px-4 py-6 sm:justify-between sm:px-6" />
      </footer>
    </div>
  );
}
