import { useState, type FormEvent } from 'react';
import { CircleAlert, Loader2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { iniciarSesion, type Sesion } from './api';

interface Props {
  onIniciada: (s: Sesion) => void;
  /** Mensaje cuando se llega aquí porque la sesión anterior expiró (401). */
  aviso?: string | null;
}

/**
 * Inicio de sesión del organizador. La protección real está en el servidor:
 * esta pantalla solo obtiene la cookie de sesión.
 */
export function InicioSesion({ onIniciada, aviso }: Props) {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (!usuario.trim() || !contrasena) {
      setError('Escribe tu usuario y tu contraseña.');
      return;
    }
    setEnviando(true);
    setError(null);
    const r = await iniciarSesion(usuario.trim(), contrasena);
    setEnviando(false);
    switch (r.tipo) {
      case 'ok':
        setContrasena('');
        onIniciada(r.sesion);
        return;
      case 'credencialesInvalidas':
        // Mensaje uniforme: no revela si el usuario existe ni si la cuenta está bloqueada.
        setError('Usuario o contraseña incorrectos. Tras varios intentos fallidos, deberás esperar antes de reintentar.');
        setContrasena('');
        return;
      case 'sinConexion':
        setError('No pudimos conectar con el servidor. Inténtalo de nuevo.');
        return;
      case 'error':
        setError('Ocurrió un error inesperado. Inténtalo de nuevo en unos segundos.');
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <div className="tarjeta shadow-nivel2">
        <div className="flex items-center gap-3 rounded-t-lg bg-primary-container px-6 py-5 text-on-primary">
          <div className="flex size-10 items-center justify-center rounded-lg bg-white/10">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-label uppercase text-on-primary-container">Área privada del comité organizador</p>
            <h1 className="font-display text-xl font-bold">Gestión de actividades</h1>
          </div>
        </div>

        <form onSubmit={enviar} noValidate className="flex flex-col gap-4 px-6 py-6">
          {aviso && (
            <p role="status" className="rounded border border-aviso-borde bg-aviso-fondo px-3 py-2 text-sm text-aviso-texto">
              {aviso}
            </p>
          )}
          <div>
            <label htmlFor="usuario" className="etiqueta">
              Usuario
            </label>
            <input
              id="usuario"
              name="usuario"
              autoComplete="username"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              disabled={enviando}
              className="campo"
            />
          </div>
          <div>
            <label htmlFor="contrasena" className="etiqueta">
              Contraseña
            </label>
            <input
              id="contrasena"
              name="contrasena"
              type="password"
              autoComplete="current-password"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              disabled={enviando}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'inicio-error' : undefined}
              className="campo"
            />
          </div>
          <div role="alert" className="empty:hidden">
            {error && (
              <p id="inicio-error" className="flex items-start gap-2 rounded border border-error-borde bg-error-fondo px-3 py-2 text-sm text-error-texto">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}
          </div>
          <button type="submit" disabled={enviando} aria-busy={enviando} className="btn btn-primario w-full">
            {enviando ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}
            {enviando ? 'Verificando…' : 'Iniciar sesión'}
          </button>
          <p className="flex items-start gap-2 text-xs text-on-surface-variant">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary-container" aria-hidden="true" />
            La sesión se cierra automáticamente tras un periodo de inactividad.
          </p>
        </form>
      </div>
    </div>
  );
}
