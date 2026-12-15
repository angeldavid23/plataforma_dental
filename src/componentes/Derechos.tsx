/** El logo es blanco: va siempre sobre el verde de la marca. */
export function Derechos({ className = '' }: { className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-menta ${className}`}>
      <img src="/assets/juda.webp" width={600} height={193} alt="JUDA, Desarrolladora de Software" className="h-12 w-auto" />
      <p>© {new Date().getFullYear()} Desarrolladora JUDA. Todos los derechos reservados.</p>
    </div>
  );
}
