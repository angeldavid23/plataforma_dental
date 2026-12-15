import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const clave = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !clave) {
  throw new Error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env');
}

// Supabase limpia el enlace del correo al iniciar, así que se lee antes de crear el cliente.
const enlace = new URLSearchParams(window.location.hash.slice(1));
export const vieneDeCorreo = ['recovery', 'invite'].includes(enlace.get('type') ?? '');
export const enlaceVencido = enlace.has('error') || enlace.has('error_code');

export const supabase = createClient(url, clave);
