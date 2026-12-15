import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { enlaceVencido, supabase } from '../lib/supabase';
import { Campo, ErrorTexto } from '../componentes/Base';
import { Antibots } from './Antibots';
import { CLAVE_ANTIBOTS } from './antibotsConfig';
import { comoReloj, esperaRestante, guardarIntentos, leerIntentos, MAX_INTENTOS, sumarFallo } from './intentos';
import { Portada } from './Portada';

function explicar(codigo: string | undefined, estado: number | undefined): string {
  if (codigo === 'email_not_confirmed') return 'Falta confirmar este correo. Revisa tu bandeja de entrada.';
  if (codigo === 'user_banned') return 'Esta cuenta está desactivada.';
  if (codigo === 'captcha_failed') return 'No se completó la verificación de seguridad. Intenta de nuevo.';
  if (estado === 429) return 'Demasiados intentos. Espera unos minutos y prueba de nuevo.';
  return 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.';
}

export function Acceso() {
  const [recuperando, setRecuperando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [visible, setVisible] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [ronda, setRonda] = useState(0);
  const [intentos, setIntentos] = useState(leerIntentos);
  const [ahora, setAhora] = useState(() => Date.now());
  const [error, setError] = useState(
    enlaceVencido ? 'El enlace del correo venció o ya se usó. Pide uno nuevo con «¿Olvidaste tu contraseña?».' : '',
  );

  const espera = esperaRestante(intentos, ahora);
  const bloqueado = espera > 0 && !recuperando;

  useEffect(() => {
    if (!bloqueado) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [bloqueado]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const inicio = Date.now();
    const previos = leerIntentos();
    if (!recuperando && esperaRestante(previos, inicio) > 0) {
      // Otra pestaña pudo agotar los intentos.
      setIntentos(previos);
      setAhora(inicio);
      return;
    }
    setError('');
    setEnviando(true);
    const captchaToken = token ?? undefined;
    const { error: fallo } = recuperando
      ? await supabase.auth.resetPasswordForEmail(correo.trim(), { redirectTo: window.location.origin, captchaToken })
      : await supabase.auth.signInWithPassword({ email: correo.trim(), password: clave, options: { captchaToken } });
    setEnviando(false);
    setToken(null);
    setRonda((r) => r + 1);
    if (!fallo) {
      if (recuperando) setEnviado(true);
      else guardarIntentos(null);
      return;
    }
    if (fallo.code !== 'invalid_credentials') return setError(explicar(fallo.code, fallo.status));

    const momento = Date.now();
    const nuevos = sumarFallo(previos, momento);
    guardarIntentos(nuevos);
    setIntentos(nuevos);
    setAhora(momento);
    setClave('');
    const quedan = MAX_INTENTOS - nuevos.fallos;
    setError(
      quedan > 0
        ? `El correo o la contraseña no son correctos. Te ${quedan === 1 ? 'queda 1 intento' : `quedan ${quedan} intentos`}.`
        : '',
    );
  };

  const cambiarModo = (r: boolean) => {
    setRecuperando(r);
    setEnviado(false);
    setError('');
  };

  if (enviado) {
    return (
      <Portada titulo="Revisa tu correo">
        <p className="mb-6">
          Si <strong className="break-words">{correo.trim()}</strong> tiene una cuenta, recibirá un enlace para crear una contraseña nueva.
        </p>
        <button type="button" onClick={() => cambiarModo(false)} className="btn btn-borde w-full">Volver a iniciar sesión</button>
      </Portada>
    );
  }

  return (
    <Portada titulo={recuperando ? 'Recupera tu contraseña' : 'Inicia sesión'}>
      <form onSubmit={enviar} className="space-y-4">
        {recuperando && <p>Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p>}
        <Campo etiqueta="Correo electrónico" type="email" autoComplete="username" required value={correo}
          onChange={(e) => setCorreo(e.target.value)} />
        {!recuperando && (
          <>
            <Campo etiqueta="Contraseña" type={visible ? 'text' : 'password'} autoComplete="current-password" required
              value={clave} onChange={(e) => setClave(e.target.value)} />
            <label className="flex min-h-11 items-center gap-2.5">
              <input type="checkbox" className="size-5 accent-quirofano" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
              Mostrar contraseña
            </label>
          </>
        )}
        {!bloqueado && <Antibots key={ronda} onToken={setToken} />}
        {bloqueado ? (
          <ErrorTexto>Fallaron {MAX_INTENTOS} intentos. Por seguridad, el acceso está en pausa.</ErrorTexto>
        ) : (
          error && <ErrorTexto>{error}</ErrorTexto>
        )}
        <button type="submit" disabled={enviando || bloqueado || (Boolean(CLAVE_ANTIBOTS) && !token)} className="btn btn-principal w-full tabular-nums">
          {bloqueado
            ? `Intenta de nuevo en ${comoReloj(espera)}`
            : recuperando ? (enviando ? 'Enviando…' : 'Enviar enlace') : enviando ? 'Entrando…' : 'Entrar'}
        </button>
        <button type="button" onClick={() => cambiarModo(!recuperando)} className="btn-texto min-h-11">
          {recuperando ? 'Volver a iniciar sesión' : '¿Olvidaste tu contraseña?'}
        </button>
      </form>
      {!recuperando && (
        <div className="mt-6 border-t border-linea pt-6">
          <p className="mb-3 text-tinta-suave">¿Solo quieres conocer la plataforma? Pruébala con pacientes inventados.</p>
          <Link to="/demo" className="btn btn-borde w-full">Ver demo</Link>
        </div>
      )}
    </Portada>
  );
}
