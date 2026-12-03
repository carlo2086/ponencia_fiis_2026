import { CircleAlert, Loader2, TriangleAlert } from 'lucide-react';
import { Dialogo } from '../../components/Dialogo';

interface Props {
  tipo: 'taller' | 'ponencia';
  titulo: string;
  /** Estado al que se quiere pasar: false = desactivar, true = reactivar. */
  activar: boolean;
  /** Solo talleres: inscritos actuales. */
  inscritos?: number;
  pendiente: boolean;
  error: string | null;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/**
 * RF-09 / RF-12: desactivar y reactivar piden confirmación; si el taller tiene inscritos,
 * el mensaje lo dice. No existe borrado físico.
 */
export function ConfirmarCambioEstado({ tipo, titulo, activar, inscritos = 0, pendiente, error, onConfirmar, onCancelar }: Props) {
  const nombre = tipo === 'taller' ? 'taller' : 'ponencia';
  const art = tipo === 'taller' ? 'el' : 'la';
  const verbo = activar ? 'Reactivar' : 'Desactivar';

  return (
    <Dialogo
      titulo={`¿${verbo} ${art} ${nombre}?`}
      descripcion={<span className="font-medium text-on-surface">«{titulo}»</span>}
      onCerrar={onCancelar}
      bloqueado={pendiente}
      ancho="sm"
      alerta
    >
      <div className="flex flex-col gap-4 text-sm">
        {activar ? (
          <p>
            {tipo === 'taller' ? 'El taller volverá' : 'La ponencia volverá'} al catálogo público
            {tipo === 'taller' ? ' y aceptará nuevas inscripciones mientras tenga cupos.' : '.'}
          </p>
        ) : (
          <>
            <p>
              {tipo === 'taller' ? 'El taller dejará' : 'La ponencia dejará'} de mostrarse en el catálogo público
              {tipo === 'taller' ? ' y no aceptará nuevas inscripciones.' : '.'} Podrás {tipo === 'taller' ? 'reactivarlo' : 'reactivarla'}{' '}
              después; no se borra nada.
            </p>
            {tipo === 'taller' && inscritos > 0 && (
              <p className="flex items-start gap-2 rounded border border-aviso-borde bg-aviso-fondo px-3 py-2 text-aviso-texto">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>
                  Este taller tiene <strong>{inscritos === 1 ? '1 inscrito' : `${inscritos} inscritos`}</strong>;{' '}
                  {inscritos === 1 ? 'se conservará' : 'se conservarán'}, pero no se aceptarán nuevos.
                </span>
              </p>
            )}
          </>
        )}

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded border border-error-borde bg-error-fondo px-3 py-2 text-error-texto">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancelar} disabled={pendiente} className="btn btn-fantasma" data-autofocus>
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={pendiente}
            aria-busy={pendiente}
            className={`btn ${activar ? 'btn-primario' : 'btn-peligro'}`}
          >
            {pendiente && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {verbo}
          </button>
        </div>
      </div>
    </Dialogo>
  );
}
