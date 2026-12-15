import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabase';
import { Campo, ErrorTexto } from '../componentes/Base';

const MINIMO = 10;

export function ClaveNueva({ onListo }: { onListo: () => void }) {
  const [clave, setClave] = useState('');
  const [repetida, setRepetida] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (clave.length < MINIMO) return setError(`Usa al menos ${MINIMO} caracteres.`);
    if (clave !== repetida) return setError('Las dos contraseñas no coinciden.');
    setError('');
    setEnviando(true);
    const { error: fallo } = await supabase.auth.updateUser({ password: clave });
    setEnviando(false);
    if (!fallo) return onListo();
    if (fallo.code === 'same_password') return setError('Esa ya es tu contraseña actual. Elige una distinta.');
    if (fallo.code === 'weak_password') return setError('Esa contraseña es fácil de adivinar. Elige una más larga.');
    setError('No se pudo cambiar la contraseña. Cierra sesión, vuelve a entrar e intenta de nuevo.');
  };

  const tipo = visible ? 'text' : 'password';
  return (
    <form onSubmit={guardar} className="space-y-4">
      <Campo etiqueta="Contraseña nueva" type={tipo} autoComplete="new-password" required value={clave}
        onChange={(e) => setClave(e.target.value)} ayuda={`Mínimo ${MINIMO} caracteres. Una frase corta funciona bien.`} />
      <Campo etiqueta="Repite la contraseña" type={tipo} autoComplete="new-password" required value={repetida}
        onChange={(e) => setRepetida(e.target.value)} />
      <label className="flex min-h-11 items-center gap-2.5">
        <input type="checkbox" className="size-5 accent-quirofano" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
        Mostrar contraseñas
      </label>
      {error && <ErrorTexto>{error}</ErrorTexto>}
      <button type="submit" disabled={enviando} className="btn btn-principal w-full">
        {enviando ? 'Guardando…' : 'Cambiar contraseña'}
      </button>
    </form>
  );
}
