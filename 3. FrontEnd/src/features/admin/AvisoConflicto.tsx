import { CircleAlert, Info, Loader2, RefreshCw } from 'lucide-react';

export type Problema =
  | { tipo: 'version' }
  | { tipo: 'recargada'; version: number; diferencias: { campo: string; actual: string }[] }
  | { tipo: 'inexistente' }
  | { tipo: 'general'; mensaje: string }
  | null;

interface Props {
  problema: Problema;
  recargando: boolean;
  onRecargar: () => void;
}

/**
 * Mensajes de la acción «Guardar» (RF-12): 409 VERSION_DESACTUALIZADA con botón para
 * recargar sin perder el borrador, 404 y errores generales.
 */
export function AvisoConflicto({ problema, recargando, onRecargar }: Props) {
  if (!problema) return null;

  if (problema.tipo === 'version') {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded border border-aviso-borde bg-aviso-fondo p-3 text-sm text-aviso-texto">
        <p className="flex items-start gap-2">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Otra persona modificó esta actividad</strong> después de que abriste el formulario. Recarga la versión
            actual: tus cambios se conservan para que los revises y vuelvas a guardar.
          </span>
        </p>
        <div>
          <button type="button" onClick={onRecargar} disabled={recargando} className="btn btn-secundario min-h-9 text-xs">
            {recargando ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="size-4" aria-hidden="true" />}
            Recargar actividad
          </button>
        </div>
      </div>
    );
  }

  if (problema.tipo === 'recargada') {
    return (
      <div role="status" className="flex flex-col gap-2 rounded border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
        <p className="flex items-start gap-2">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Se cargó la versión {problema.version}. Tu borrador sigue en el formulario.
            {problema.diferencias.length === 0
              ? ' Coincide con los valores actuales.'
              : ' Estos son los valores actuales en el sistema; compáralos antes de guardar:'}
          </span>
        </p>
        {problema.diferencias.length > 0 && (
          <dl className="ml-6 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            {problema.diferencias.map((d) => (
              <div key={d.campo} className="contents">
                <dt className="font-semibold">{d.campo}</dt>
                <dd className="break-words">{d.actual}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    );
  }

  const mensaje =
    problema.tipo === 'inexistente' ? 'Esta actividad ya no existe. Cierra el formulario y actualiza la lista.' : problema.mensaje;
  return (
    <p role="alert" className="flex items-start gap-2 rounded border border-error-borde bg-error-fondo px-3 py-2 text-sm text-error-texto">
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {mensaje}
    </p>
  );
}

/** Mensaje para resultados de gestión que no corresponden a un campo concreto. */
export function mensajeGeneral(tipo: 'sinPermiso' | 'sinConexion' | 'error'): string {
  switch (tipo) {
    case 'sinPermiso':
      return 'Tu usuario no tiene permiso para esta operación o el formulario caducó. Recarga la página e inténtalo de nuevo.';
    case 'sinConexion':
      return 'No pudimos conectar con el servidor. Tus cambios se conservan; inténtalo de nuevo.';
    case 'error':
      return 'Ocurrió un error inesperado. Tus cambios se conservan; inténtalo de nuevo.';
  }
}
