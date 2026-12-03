import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface Props {
  titulo: string;
  descripcion?: ReactNode;
  onCerrar: () => void;
  children: ReactNode;
  ancho?: 'sm' | 'md' | 'lg';
  /** Mientras es true, Escape y el fondo no cierran el diálogo. */
  bloqueado?: boolean;
  /** Rol `alertdialog` para confirmaciones. */
  alerta?: boolean;
}

const SELECTOR_FOCO =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Diálogo modal accesible: foco inicial dentro, foco atrapado con Tab,
 * Escape para cerrar y devolución del foco al elemento que lo abrió.
 */
export function Dialogo({ titulo, descripcion, onCerrar, children, ancho = 'md', bloqueado, alerta }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const idDescripcion = useId();
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;
  const bloqueo = useRef(bloqueado);
  bloqueo.current = bloqueado;

  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const enfocables = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(SELECTOR_FOCO) ?? []);
    const preferido = panel.current?.querySelector<HTMLElement>('[data-autofocus]');
    const primeroContenido = contenido.current?.querySelector<HTMLElement>(SELECTOR_FOCO);
    (preferido ?? primeroContenido ?? panel.current)?.focus();

    function alTeclear(e: KeyboardEvent) {
      if (e.key === 'Escape' && !bloqueo.current) {
        e.stopPropagation();
        cerrar.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const lista = enfocables();
      if (lista.length === 0) return;
      const primero = lista[0]!;
      const ultimo = lista[lista.length - 1]!;
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault();
        primero.focus();
      }
    }
    document.addEventListener('keydown', alTeclear);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', alTeclear);
      document.body.style.overflow = overflow;
      previo?.focus?.();
    };
  }, []);

  const anchos = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-2xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-900/45" aria-hidden="true" onClick={() => !bloqueado && onCerrar()} />
      <div
        ref={panel}
        role={alerta ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descripcion ? idDescripcion : undefined}
        tabIndex={-1}
        className={`relative flex max-h-[92vh] w-full ${anchos[ancho]} flex-col overflow-hidden rounded-t-xl bg-white shadow-nivel3 sm:rounded-xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-borde px-6 py-4">
          <div>
            <h2 id={idTitulo} className="font-display text-lg font-bold text-primary">
              {titulo}
            </h2>
            {descripcion && (
              <div id={idDescripcion} className="mt-1 text-sm text-on-surface-variant">
                {descripcion}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={bloqueado}
            className="rounded p-1 text-on-surface-variant hover:bg-surface-container disabled:opacity-50"
            aria-label="Cerrar"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div ref={contenido} className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
