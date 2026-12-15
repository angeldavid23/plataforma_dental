/** Clave pública de Cloudflare Turnstile. Sin ella, la app funciona sin verificación antibots. */
export const CLAVE_ANTIBOTS: string | undefined = import.meta.env.VITE_TURNSTILE_SITE_KEY || undefined;
