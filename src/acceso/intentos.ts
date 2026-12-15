export const MAX_INTENTOS = 3;
export const ESPERA_MS = 15 * 60_000;
const LLAVE = 'acceso-intentos';

export interface Intentos {
  fallos: number;
  /** Momento del último fallo; el bloqueo se cuenta desde aquí. */
  ultimo: number;
}

const LIMPIO: Intentos = { fallos: 0, ultimo: 0 };

/** Pasada la espera, o si el reloj del equipo retrocedió, la cuenta vuelve a empezar. */
export function vigentes(i: Intentos, ahora: number): Intentos {
  const pasado = ahora - i.ultimo;
  return pasado < 0 || pasado >= ESPERA_MS ? LIMPIO : i;
}

export const sumarFallo = (i: Intentos, ahora: number): Intentos => ({
  fallos: vigentes(i, ahora).fallos + 1,
  ultimo: ahora,
});

export function esperaRestante(i: Intentos, ahora: number): number {
  const v = vigentes(i, ahora);
  return v.fallos >= MAX_INTENTOS ? v.ultimo + ESPERA_MS - ahora : 0;
}

export const comoReloj = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

// Frena a personas en este navegador. A los bots que llaman directo a Supabase los detiene la verificación antibots.
export function leerIntentos(): Intentos {
  try {
    const i = JSON.parse(localStorage.getItem(LLAVE) ?? 'null');
    return Number.isFinite(i?.fallos) && Number.isFinite(i?.ultimo) ? i : LIMPIO;
  } catch {
    return LIMPIO;
  }
}

export function guardarIntentos(i: Intentos | null) {
  try {
    if (i) localStorage.setItem(LLAVE, JSON.stringify(i));
    else localStorage.removeItem(LLAVE);
  } catch {
    // Sin almacenamiento (modo privado estricto) la cuenta dura mientras la página esté abierta.
  }
}
