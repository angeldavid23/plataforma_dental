import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { KeyRound, LogOut } from 'lucide-react';
import { supabase, vieneDeCorreo } from '../lib/supabase';
import { fuenteSupabase } from '../datos/fuenteSupabase';
import { ClinicaContext, useAviso } from '../datos/contexto';
import { Cargando, Dialogo } from '../componentes/Base';
import { Marco } from '../componentes/Marco';
import { Acceso } from './Acceso';
import { ClaveNueva } from './ClaveNueva';
import { Portada } from './Portada';

const CLINICA = { fuente: fuenteSupabase, base: '' };

/** `undefined`: todavía no se sabe. `null`: nadie ha iniciado sesión. */
type Usuario = string | null | undefined;

export function AppClinica() {
  const avisar = useAviso();
  const [usuario, setUsuario] = useState<Usuario>(undefined);
  const [permiso, setPermiso] = useState<{ usuario: string; ok: boolean } | null>(null);
  const [crearClave, setCrearClave] = useState(vieneDeCorreo);
  const [cambiarClave, setCambiarClave] = useState(false);
  const [confirmarSalida, setConfirmarSalida] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === 'PASSWORD_RECOVERY') setCrearClave(true);
      if (evento === 'SIGNED_OUT') setCambiarClave(false);
      setUsuario(sesion?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!usuario) return;
    let vigente = true;
    // Solo sirve para mostrar un mensaje claro: quien protege los datos es la base de datos.
    supabase.rpc('es_autorizado').then(({ data }) => {
      if (vigente) setPermiso({ usuario, ok: data !== false });
    });
    return () => {
      vigente = false;
    };
  }, [usuario]);

  const salir = () => {
    setConfirmarSalida(false);
    void supabase.auth.signOut({ scope: 'local' });
  };
  // El expediente cancela `beforeunload` cuando tiene cambios sin guardar.
  const pedirSalida = () => {
    if (window.dispatchEvent(new Event('beforeunload', { cancelable: true }))) salir();
    else setConfirmarSalida(true);
  };

  if (usuario === undefined) return <Cargando texto="Abriendo…" />;
  if (usuario === null) return <Acceso />;
  if (crearClave) {
    return (
      <Portada titulo="Crea tu contraseña">
        <ClaveNueva onListo={() => { setCrearClave(false); avisar('Contraseña cambiada'); }} />
      </Portada>
    );
  }
  if (permiso?.usuario !== usuario) return <Cargando texto="Abriendo…" />;
  if (!permiso.ok) {
    return (
      <Portada titulo="Cuenta sin acceso">
        <p className="mb-6">Tu cuenta existe, pero no está autorizada para ver los expedientes. Pide acceso al administrador.</p>
        <button type="button" onClick={salir} className="btn btn-principal w-full">Cerrar sesión</button>
      </Portada>
    );
  }

  const claseAccion = 'flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-quirofano-oscuro';
  return (
    <ClinicaContext value={CLINICA}>
      <Marco
        acciones={
          <>
            <button type="button" onClick={() => setCambiarClave(true)} className={claseAccion} aria-label="Cambiar contraseña">
              <KeyRound size={19} aria-hidden /> <span className="max-sm:hidden">Cambiar contraseña</span>
            </button>
            <button type="button" onClick={pedirSalida} className={claseAccion}>
              <LogOut size={19} aria-hidden /> Salir
            </button>
          </>
        }
      >
        <Outlet />
      </Marco>
      {cambiarClave && (
        <Dialogo titulo="Cambiar contraseña" onCerrar={() => setCambiarClave(false)}>
          <ClaveNueva onListo={() => { setCambiarClave(false); avisar('Contraseña cambiada'); }} />
        </Dialogo>
      )}
      {confirmarSalida && (
        <Dialogo titulo="Tienes cambios sin guardar" onCerrar={() => setConfirmarSalida(false)}>
          <p className="mb-6">Si sales ahora, se perderán los cambios de este expediente.</p>
          <div className="flex flex-wrap justify-end gap-2 max-sm:*:grow">
            <button type="button" onClick={salir} className="btn btn-borde">Salir sin guardar</button>
            <button type="button" onClick={() => setConfirmarSalida(false)} className="btn btn-principal">Seguir editando</button>
          </div>
        </Dialogo>
      )}
    </ClinicaContext>
  );
}
