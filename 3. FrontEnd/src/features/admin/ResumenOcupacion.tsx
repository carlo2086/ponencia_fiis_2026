import { Info, Presentation, Ticket, Users, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import type { PonenciaAdmin, TallerAdmin } from './api';

/** Cifras calculadas a partir de las listas de gestión; no requieren endpoints adicionales. */
export function ResumenOcupacion({ talleres, ponencias }: { talleres: TallerAdmin[]; ponencias: PonenciaAdmin[] }) {
  const activos = talleres.filter((t) => t.activo);
  const inscritos = talleres.reduce((s, t) => s + t.inscritos, 0);
  const cuposActivos = activos.reduce((s, t) => s + t.cupos, 0);
  const inscritosActivos = activos.reduce((s, t) => s + t.inscritos, 0);
  const ocupacion = cuposActivos > 0 ? Math.round((inscritosActivos / cuposActivos) * 100) : 0;

  return (
    <section aria-labelledby="titulo-resumen" className="flex flex-col gap-4">
      <h2 id="titulo-resumen" className="sr-only">
        Resumen de ocupación
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metrica icono={<Wrench className="size-5" />} etiqueta="Talleres activos" valor={`${activos.length}`} detalle={`de ${talleres.length} registrados`} />
        <Metrica icono={<Ticket className="size-5" />} etiqueta="Inscripciones en talleres" valor={`${inscritos}`} detalle="incluye talleres inactivos" />
        <Metrica
          icono={<Users className="size-5" />}
          etiqueta="Ocupación (talleres activos)"
          valor={`${ocupacion} %`}
          detalle={`${inscritosActivos} de ${cuposActivos} cupos`}
          barra={ocupacion}
        />
        <Metrica
          icono={<Presentation className="size-5" />}
          etiqueta="Ponencias activas"
          valor={`${ponencias.filter((p) => p.activo).length}`}
          detalle={`de ${ponencias.length} registradas`}
        />
      </div>
      <p className="flex items-start gap-2 text-xs text-on-surface-variant">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Las cifras cuentan reservas registradas en talleres. No incluyen inscripciones solo al pase ni miden la asistencia en sala.
      </p>
    </section>
  );
}

function Metrica({ icono, etiqueta, valor, detalle, barra }: { icono: ReactNode; etiqueta: string; valor: string; detalle: string; barra?: number }) {
  return (
    <div className="tarjeta flex flex-col gap-2 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-label uppercase text-on-surface-variant">{etiqueta}</p>
        <span className="flex size-8 shrink-0 items-center justify-center rounded bg-surface-container-low text-primary-container" aria-hidden="true">
          {icono}
        </span>
      </div>
      <p className="num font-display text-3xl font-bold text-primary">{valor}</p>
      {barra !== undefined && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-variant" aria-hidden="true">
          <div className={`h-full rounded-full ${barra > 70 ? 'bg-secondary-container' : 'bg-primary-container'}`} style={{ width: `${Math.min(barra, 100)}%` }} />
        </div>
      )}
      <p className="text-xs text-on-surface-variant">{detalle}</p>
    </div>
  );
}
