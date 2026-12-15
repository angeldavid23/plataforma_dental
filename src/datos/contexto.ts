import { createContext, useContext } from 'react';
import type { FuenteDatos } from './tipos';

interface Clinica {
  fuente: FuenteDatos;
  /** Prefijo de las rutas: vacío en la clínica real, `/demo` en la demo. */
  base: string;
}

export const ClinicaContext = createContext<Clinica | null>(null);

export function useClinica(): Clinica {
  const c = useContext(ClinicaContext);
  if (!c) throw new Error('Falta ClinicaContext');
  return c;
}

export const AvisoContext = createContext<(texto: string) => void>(() => {});
export const useAviso = () => useContext(AvisoContext);

export const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : 'Ocurrió un error inesperado.');
