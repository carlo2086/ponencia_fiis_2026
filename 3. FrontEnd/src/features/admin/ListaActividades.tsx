import type { ReactNode } from 'react';
import { CalendarDays, Pencil, Plus, Power, PowerOff, Presentation, Wrench } from 'lucide-react';
import { fechaCorta, formatearMonto } from '../../lib/formato';
import type { PonenciaAdmin, TallerAdmin } from './api';

export type Pestana = 'talleres' | 'ponencias';
export type FiltroEstado = 'todas' | 'activas' | 'inactivas';

interface Props {
  pestana: Pestana;
  onPestana: (p: Pestana) => void;
  filtro: FiltroEstado;
  onFiltro: (f: FiltroEstado) => void;
  talleres: TallerAdmin[];
  ponencias: PonenciaAdmin[];
  onNuevo: () => void;
  onEditarTaller: (t: TallerAdmin) => void;
  onEditarPonencia: (p: PonenciaAdmin) => void;
  onEstadoTaller: (t: TallerAdmin) => void;
  onEstadoPonencia: (p: PonenciaAdmin) => void;
}

const FILTROS: { valor: FiltroEstado; texto: string }[] = [
  { valor: 'todas', texto: 'Todas' },
  { valor: 'activas', texto: 'Activas' },
  { valor: 'inactivas', texto: 'Inactivas' },
];

function filtrar<T extends { activo: boolean; fecha: string; titulo: string }>(lista: T[], filtro: FiltroEstado): T[] {
  return lista
    .filter((a) => filtro === 'todas' || a.activo === (filtro === 'activas'))
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.titulo.localeCompare(b.titulo, 'es'));
}

/** RF-10: ponencias y talleres activos e inactivos, con estado, inscritos, cupos y versión. */
export function ListaActividades(p: Props) {
  const talleres = filtrar(p.talleres, p.filtro);
  const ponencias = filtrar(p.ponencias, p.filtro);
  const esTalleres = p.pestana === 'talleres';

  return (
    <section className="tarjeta overflow-hidden" aria-labelledby="titulo-actividades">
      <div className="flex flex-col gap-4 border-b border-borde p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="titulo-actividades" className="flex items-center gap-2 font-display text-xl font-semibold text-primary">
            <span className="size-2 rounded-full bg-primary-container" aria-hidden="true" />
            Actividades del ciclo
          </h2>
          <button type="button" onClick={p.onNuevo} className="btn btn-primario">
            <Plus className="size-4" aria-hidden="true" />
            {esTalleres ? 'Nuevo taller' : 'Nueva ponencia'}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Tipo de actividad" className="inline-flex rounded-lg bg-surface-container-low p-1">
            <BotonPestana activa={esTalleres} controla="panel-actividades" onClick={() => p.onPestana('talleres')}>
              <Wrench className="size-4" aria-hidden="true" /> Talleres
              <span className="num rounded bg-white/70 px-1.5 text-xs text-on-surface">{p.talleres.length}</span>
            </BotonPestana>
            <BotonPestana activa={!esTalleres} controla="panel-actividades" onClick={() => p.onPestana('ponencias')}>
              <Presentation className="size-4" aria-hidden="true" /> Ponencias
              <span className="num rounded bg-white/70 px-1.5 text-xs text-on-surface">{p.ponencias.length}</span>
            </BotonPestana>
          </div>

          <fieldset className="flex items-center gap-2">
            <legend className="sr-only">Filtrar por estado</legend>
            <span className="text-xs font-semibold uppercase tracking-wide text-on-surface-variant" aria-hidden="true">
              Estado
            </span>
            <div className="inline-flex rounded-lg border border-borde p-0.5">
              {FILTROS.map((f) => (
                <label
                  key={f.valor}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ambar ${
                    p.filtro === f.valor ? 'bg-primary-container text-on-primary' : 'text-on-surface-variant hover:bg-surface-container-low'
                  }`}
                >
                  <input
                    type="radio"
                    name="filtro-estado"
                    value={f.valor}
                    checked={p.filtro === f.valor}
                    onChange={() => p.onFiltro(f.valor)}
                    className="sr-only"
                  />
                  {f.texto}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </div>

      <div id="panel-actividades" role="tabpanel" className="overflow-x-auto">
        {esTalleres ? (
          <TablaTalleres talleres={talleres} onEditar={p.onEditarTaller} onEstado={p.onEstadoTaller} />
        ) : (
          <TablaPonencias ponencias={ponencias} onEditar={p.onEditarPonencia} onEstado={p.onEstadoPonencia} />
        )}
        {(esTalleres ? talleres : ponencias).length === 0 && (
          <p className="px-6 py-10 text-center text-sm text-on-surface-variant">
            {p.filtro === 'todas'
              ? `Aún no hay ${esTalleres ? 'talleres' : 'ponencias'} registrados.`
              : `No hay ${esTalleres ? 'talleres' : 'ponencias'} ${p.filtro}.`}
          </p>
        )}
      </div>
    </section>
  );
}

function BotonPestana({ activa, controla, onClick, children }: { activa: boolean; controla: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={activa}
      aria-controls={controla}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${
        activa ? 'bg-primary-container text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
      }`}
    >
      {children}
    </button>
  );
}

function ChipEstado({ activo }: { activo: boolean }) {
  return activo ? (
    <span className="chip border-exito-borde bg-exito-fondo text-exito-texto">Activo</span>
  ) : (
    <span className="chip border-slate-300 bg-slate-100 text-slate-600">Inactivo</span>
  );
}

const TH = 'px-4 py-3 text-left text-label uppercase text-on-surface-variant';

function TablaTalleres({ talleres, onEditar, onEstado }: { talleres: TallerAdmin[]; onEditar: (t: TallerAdmin) => void; onEstado: (t: TallerAdmin) => void }) {
  if (talleres.length === 0) return null;
  return (
    <table className="w-full min-w-[56rem] border-collapse text-sm">
      <caption className="sr-only">Talleres registrados</caption>
      <thead className="bg-surface-container-low">
        <tr>
          <th scope="col" className={TH}>Taller e instructores</th>
          <th scope="col" className={TH}>Fecha</th>
          <th scope="col" className={TH}>Inscritos / cupos</th>
          <th scope="col" className={TH}>Precios (est. / púb.)</th>
          <th scope="col" className={TH}>Estado</th>
          <th scope="col" className={`${TH} text-right`}>Versión</th>
          <th scope="col" className={`${TH} text-right`}>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {talleres.map((t) => {
          const pct = t.cupos > 0 ? Math.round((t.inscritos / t.cupos) * 100) : 0;
          const lleno = t.inscritos >= t.cupos;
          return (
            <tr key={t.id} className={`border-t border-borde align-top ${t.activo ? '' : 'bg-slate-50 text-on-surface-variant'}`}>
              <td className="max-w-xs px-4 py-4">
                <p className="font-semibold text-on-surface">{t.titulo}</p>
                <p className="mt-0.5 text-xs text-on-surface-variant">{t.instructores}</p>
              </td>
              <td className="whitespace-nowrap px-4 py-4">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="size-4 text-on-surface-variant" aria-hidden="true" />
                  {fechaCorta(t.fecha)}
                </span>
              </td>
              <td className="px-4 py-4">
                <p className="num font-semibold">
                  {t.inscritos} / {t.cupos}
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div
                    className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-variant"
                    role="img"
                    aria-label={`Ocupación ${pct} %`}
                  >
                    <div
                      className={`h-full rounded-full ${lleno ? 'bg-error' : pct > 70 ? 'bg-secondary-container' : 'bg-primary-container'}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <span className="num text-xs text-on-surface-variant">{pct} %</span>
                </div>
              </td>
              <td className="num whitespace-nowrap px-4 py-4">
                {formatearMonto(t.precioEstudiante)} / {formatearMonto(t.precioPublico)}
              </td>
              <td className="px-4 py-4">
                <ChipEstado activo={t.activo} />
              </td>
              <td className="num px-4 py-4 text-right">v{t.version}</td>
              <td className="px-4 py-4">
                <Acciones titulo={t.titulo} activo={t.activo} onEditar={() => onEditar(t)} onEstado={() => onEstado(t)} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function TablaPonencias({ ponencias, onEditar, onEstado }: { ponencias: PonenciaAdmin[]; onEditar: (p: PonenciaAdmin) => void; onEstado: (p: PonenciaAdmin) => void }) {
  if (ponencias.length === 0) return null;
  return (
    <table className="w-full min-w-[48rem] border-collapse text-sm">
      <caption className="sr-only">Ponencias registradas</caption>
      <thead className="bg-surface-container-low">
        <tr>
          <th scope="col" className={TH}>Ponencia</th>
          <th scope="col" className={TH}>Expositor</th>
          <th scope="col" className={TH}>Fecha</th>
          <th scope="col" className={TH}>Estado</th>
          <th scope="col" className={`${TH} text-right`}>Versión</th>
          <th scope="col" className={`${TH} text-right`}>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {ponencias.map((p) => (
          <tr key={p.id} className={`border-t border-borde align-top ${p.activo ? '' : 'bg-slate-50 text-on-surface-variant'}`}>
            <td className="max-w-sm px-4 py-4 font-semibold text-on-surface">{p.titulo}</td>
            <td className="px-4 py-4">{p.expositor}</td>
            <td className="whitespace-nowrap px-4 py-4">{fechaCorta(p.fecha)}</td>
            <td className="px-4 py-4">
              <ChipEstado activo={p.activo} />
            </td>
            <td className="num px-4 py-4 text-right">v{p.version}</td>
            <td className="px-4 py-4">
              <Acciones titulo={p.titulo} activo={p.activo} onEditar={() => onEditar(p)} onEstado={() => onEstado(p)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Acciones({ titulo, activo, onEditar, onEstado }: { titulo: string; activo: boolean; onEditar: () => void; onEstado: () => void }) {
  return (
    <div className="flex justify-end gap-1">
      <button type="button" onClick={onEditar} className="btn btn-fantasma min-h-9 px-2.5 text-xs" aria-label={`Editar «${titulo}»`}>
        <Pencil className="size-4" aria-hidden="true" /> Editar
      </button>
      <button
        type="button"
        onClick={onEstado}
        className={`btn min-h-9 px-2.5 text-xs ${activo ? 'text-red-700 hover:bg-red-50' : 'text-exito-texto hover:bg-exito-fondo'}`}
        aria-label={`${activo ? 'Desactivar' : 'Reactivar'} «${titulo}»`}
      >
        {activo ? <PowerOff className="size-4" aria-hidden="true" /> : <Power className="size-4" aria-hidden="true" />}
        {activo ? 'Desactivar' : 'Reactivar'}
      </button>
    </div>
  );
}
