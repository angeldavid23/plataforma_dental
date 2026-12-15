import { useEffect, useRef, useState } from 'react';
import { CLAVE_ANTIBOTS } from './antibotsConfig';

interface Turnstile {
  render(el: HTMLElement, opciones: Record<string, unknown>): string;
  remove(id: string): void;
}

let carga: Promise<Turnstile> | undefined;

function cargarTurnstile(): Promise<Turnstile> {
  carga ??= new Promise((listo, fallo) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = () => listo((window as unknown as { turnstile: Turnstile }).turnstile);
    s.onerror = () => {
      s.remove();
      carga = undefined;
      fallo(new Error('No cargó la verificación'));
    };
    document.head.append(s);
  });
  return carga;
}

/** Cada comprobante sirve para un solo intento: quien lo usa debe cambiar `key` para pedir otro. */
export function Antibots({ onToken }: { onToken: (token: string | null) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (!CLAVE_ANTIBOTS) return;
    let quitar = () => {};
    let vigente = true;
    cargarTurnstile().then(
      (t) => {
        if (!vigente || !caja.current) return;
        const id = t.render(caja.current, {
          sitekey: CLAVE_ANTIBOTS,
          language: 'es',
          theme: 'light',
          size: 'flexible',
          callback: (token: string) => onToken(token),
          'expired-callback': () => onToken(null),
          'error-callback': () => {
            onToken(null);
            setFallo(true);
          },
        });
        quitar = () => t.remove(id);
      },
      () => vigente && setFallo(true),
    );
    return () => {
      vigente = false;
      quitar();
    };
  }, [onToken]);

  if (!CLAVE_ANTIBOTS) return null;
  return (
    <div>
      <div ref={caja} />
      {fallo && (
        <p role="alert" className="text-rojo">
          No cargó la verificación de seguridad. Desactiva el bloqueador de anuncios en esta página y recárgala.
        </p>
      )}
    </div>
  );
}
