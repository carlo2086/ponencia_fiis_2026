import type { ReactNode } from 'react';
import { CalendarDays, Users } from 'lucide-react';
import { fechaCorta, formatearMonto, sumarMontos } from '../../lib/formato';
import type { Catalogo, Categoria, TallerPublico } from '../catalogo/tipos';

interface Props {
  talleres: TallerPublico[];
  categoria: Categoria;
  seleccionado: number | null;
  onSeleccion: (id: number | null) => void;
  error?: string;
  deshabilitado?: boolean;
}

/** Total de referencia: pase + taller elegido. El monto válido es el que devuelve el servidor. */
export function totalReferencial(catalogo: Catalogo, categoria: Categoria, tallerId: number | null): string {
  const taller = catalogo.talleres.find((t) => t.id === tallerId);
  return taller ? sumarMontos(catalogo.pase[categoria], taller.precios[categoria]) : sumarMontos(catalogo.pase[categoria]);
}

/** Talleres con fecha, cupos y precio según categoría; los agotados no se pueden elegir. */
export function SelectorTaller({ talleres, categoria, seleccionado, onSeleccion, error, deshabilitado }: Props) {
  return (
    <fieldset aria-describedby={error ? 'taller-error' : undefined}>
      <legend className="etiqueta">Taller (opcional)</legend>
      <div className="flex flex-col gap-2">
        <Opcion activa={seleccionado === null} deshabilitada={deshabilitado}>
          <input
            type="radio"
            name="taller"
            value=""
            checked={seleccionado === null}
            onChange={() => onSeleccion(null)}
            disabled={deshabilitado}
            className="mt-1 accent-primary-container"
          />
          <span className="flex flex-col">
            <span className="text-sm font-semibold">Solo pase a las ponencias</span>
            <span className="text-xs text-on-surface-variant">Sin taller. Podrás asistir a todas las ponencias del ciclo.</span>
          </span>
        </Opcion>

        {talleres.map((t) => {
          const activa = seleccionado === t.id;
          return (
            <Opcion key={t.id} activa={activa} deshabilitada={deshabilitado || t.agotado} agotado={t.agotado}>
              <input
                type="radio"
                name="taller"
                value={t.id}
                checked={activa}
                onChange={() => onSeleccion(t.id)}
                disabled={deshabilitado || t.agotado}
                aria-describedby={`taller-${t.id}-detalle`}
                className="mt-1 accent-primary-container"
              />
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-start justify-between gap-2">
                  <span className="text-sm font-semibold">{t.titulo}</span>
                  <span className="num shrink-0 text-sm font-bold text-primary">{formatearMonto(t.precios[categoria])}</span>
                </span>
                <span id={`taller-${t.id}-detalle`} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
                  <span>{t.instructores}</span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-3.5" aria-hidden="true" /> {fechaCorta(t.fecha)}
                  </span>
                  {t.agotado ? (
                    <span className="chip border-error-borde bg-error-fondo text-error-texto">Agotado</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-exito-texto">
                      <Users className="size-3.5" aria-hidden="true" />
                      {t.cuposDisponibles === 1 ? '1 cupo disponible' : `${t.cuposDisponibles} cupos disponibles`}
                    </span>
                  )}
                </span>
              </span>
            </Opcion>
          );
        })}
      </div>
      {error && (
        <p id="taller-error" className="mt-2 text-sm text-error">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Opcion({
  activa,
  deshabilitada,
  agotado,
  children,
}: {
  activa: boolean;
  deshabilitada?: boolean;
  agotado?: boolean;
  children: ReactNode;
}) {
  return (
    <label
      className={`flex items-start gap-3 rounded border px-3 py-2.5 transition-colors ${
        agotado
          ? 'cursor-not-allowed border-borde bg-slate-50 opacity-70'
          : activa
            ? 'cursor-pointer border-primary-container bg-surface-container-low shadow-nivel2'
            : `border-borde bg-surface-container-lowest ${deshabilitada ? '' : 'cursor-pointer hover:bg-surface-container-low'}`
      } ${activa ? 'border-l-4 border-l-primary-container' : ''}`}
    >
      {children}
    </label>
  );
}
