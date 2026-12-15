import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { AvisoContext } from '../datos/contexto';

export function Campo({ etiqueta, ayuda, ...props }: { etiqueta: string; ayuda?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-semibold">{etiqueta}</label>
      <input id={id} aria-describedby={ayuda ? `${id}-a` : undefined} {...props} className="campo" />
      {ayuda && <p id={`${id}-a`} className="mt-1 text-sm text-tinta-suave">{ayuda}</p>}
    </div>
  );
}

export function ErrorTexto({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-rojo-suave px-3 py-2.5 text-rojo">
      <CircleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function Dialogo({ titulo, onCerrar, ancho = 'max-w-lg', children }: {
  titulo: string;
  onCerrar: () => void;
  ancho?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      className={`m-auto w-[calc(100%-1.5rem)] ${ancho} rounded-xl bg-white p-5 text-tinta shadow-2xl sm:p-7`}
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <h2 id={id} className="text-2xl font-bold leading-tight">{titulo}</h2>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-menta">
          <X size={22} aria-hidden />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Avisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<{ texto: string; n: number } | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  const [avisar] = useState(() => (texto: string) => setAviso((a) => ({ texto, n: (a?.n ?? 0) + 1 })));

  return (
    <AvisoContext value={avisar}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
        {aviso && (
          <p key={aviso.n} className="flex items-center gap-2 rounded-lg bg-tinta px-4 py-3 text-white shadow-lg">
            <CheckCircle2 size={20} aria-hidden /> {aviso.texto}
          </p>
        )}
      </div>
    </AvisoContext>
  );
}

export function Cargando({ texto }: { texto: string }) {
  return <p role="status" className="py-24 text-center text-tinta-suave">{texto}</p>;
}
