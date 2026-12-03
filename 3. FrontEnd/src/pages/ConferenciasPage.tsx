import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CircleAlert,
  GraduationCap,
  Loader2,
  Mic,
  RefreshCw,
  Search,
  Star,
  UserRoundCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useCatalogo } from '../features/catalogo/api';
import { NOMBRE_CATEGORIA, type Catalogo } from '../features/catalogo/tipos';
import { bloqueFecha, fechaCorta, formatearMonto, normalizarBusqueda, rangoFechas } from '../lib/formato';

export function ConferenciasPage() {
  const { estado, recargar } = useCatalogo();

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent via-surface-container-low to-primary-fixed/50" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-7xl px-4 pb-8 pt-6 lg:px-10">
          <nav aria-label="Ruta de navegación" className="flex items-center gap-1 text-xs font-medium text-on-surface-variant">
            <span>Portal FIIS 2026</span>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <span className="text-primary" aria-current="page">
              Ciclo de Conferencias 2026
            </span>
          </nav>
          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="flex items-center gap-1.5 text-label uppercase text-secondary">
                <GraduationCap className="size-4" aria-hidden="true" /> Facultad de Ingeniería en Informática y Sistemas · UNAS
              </p>
              <h1 className="mt-2 text-4xl font-bold tracking-tight text-primary sm:text-display">Conferencias y talleres</h1>
              <p className="mt-3 text-base text-on-surface-variant sm:text-lg">
                VIII Ciclo de Conferencias y Talleres FIIS 2026 · Tingo María, Perú. Revisa el programa e inscríbete en línea:
                el pase incluye todas las ponencias y puedes sumar un taller.
              </p>
            </div>
            {estado.tipo === 'listo' && <Periodo catalogo={estado.catalogo} />}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 lg:px-10">
        {estado.tipo === 'cargando' && (
          <p role="status" className="flex items-center justify-center gap-2 py-24 text-on-surface-variant">
            <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Cargando el programa…
          </p>
        )}
        {estado.tipo === 'error' && (
          <div role="alert" className="tarjeta mx-auto my-10 flex max-w-lg flex-col items-center gap-4 p-8 text-center">
            <CircleAlert className="size-8 text-error" aria-hidden="true" />
            <p>
              {estado.sinConexion
                ? 'No pudimos conectar con el servidor para cargar el programa.'
                : 'No se pudo cargar el programa en este momento.'}
            </p>
            <button type="button" onClick={() => void recargar()} className="btn btn-secundario">
              <RefreshCw className="size-4" aria-hidden="true" /> Reintentar
            </button>
          </div>
        )}
        {estado.tipo === 'listo' && <Programa catalogo={estado.catalogo} />}
      </div>
    </>
  );
}

function Periodo({ catalogo }: { catalogo: Catalogo }) {
  const fechas = [...catalogo.ponencias, ...catalogo.talleres].map((a) => a.fecha).sort();
  if (fechas.length === 0) return null;
  const inicio = fechas[0]!;
  const fin = fechas[fechas.length - 1]!;
  return (
    <div className="flex items-center gap-4 rounded-lg bg-surface-container px-5 py-3">
      <div className="flex size-11 items-center justify-center rounded bg-primary-container text-on-primary">
        <CalendarDays className="size-5" aria-hidden="true" />
      </div>
      <div>
        <p className="text-label uppercase text-on-surface-variant">Periodo del ciclo</p>
        <p className="font-display text-base font-bold text-primary">
          {rangoFechas(inicio, fin)}
        </p>
      </div>
    </div>
  );
}

function Programa({ catalogo }: { catalogo: Catalogo }) {
  const [busqueda, setBusqueda] = useState('');
  const [dia, setDia] = useState<string | null>(null);

  const dias = useMemo(
    () => [...new Set([...catalogo.ponencias, ...catalogo.talleres].map((a) => a.fecha))].sort(),
    [catalogo],
  );

  const termino = normalizarBusqueda(busqueda);
  const coincide = (a: { titulo: string; fecha: string }, persona: string) =>
    (dia === null || a.fecha === dia) && (!termino || normalizarBusqueda(`${a.titulo} ${persona}`).includes(termino));

  const ponencias = catalogo.ponencias.filter((p) => coincide(p, p.expositor)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const talleres = catalogo.talleres.filter((t) => coincide(t, t.instructores)).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const total = ponencias.length + talleres.length;

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-8">
        <div className="tarjeta flex flex-col gap-4 p-4 sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor="buscar" className="sr-only">
                Buscar por título, expositor o instructor
              </label>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-on-surface-variant" aria-hidden="true" />
              <input
                id="buscar"
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por título, expositor o instructor"
                className="campo bg-surface-container-low pl-11"
              />
            </div>
            {(busqueda || dia) && (
              <button
                type="button"
                className="btn bg-surface-container text-primary hover:bg-surface-container-high"
                onClick={() => {
                  setBusqueda('');
                  setDia(null);
                }}
              >
                <X className="size-4" aria-hidden="true" /> Limpiar filtros
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Filtrar por día" className="inline-flex flex-wrap rounded-lg bg-surface-container-low p-1">
              {[null, ...dias].map((d) => (
                <button
                  key={d ?? 'todos'}
                  type="button"
                  aria-pressed={dia === d}
                  onClick={() => setDia(d)}
                  className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                    dia === d ? 'bg-white text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {d === null ? 'Todos los días' : fechaCorta(d)}
                </button>
              ))}
            </div>
            <p className="text-sm text-on-surface-variant" role="status">
              Resultados: <strong className="num text-primary">{total}</strong> {total === 1 ? 'actividad' : 'actividades'}
            </p>
          </div>
        </div>

        {total === 0 && (
          <p className="tarjeta px-6 py-12 text-center text-on-surface-variant">
            {catalogo.ponencias.length + catalogo.talleres.length === 0
              ? 'Aún no hay actividades publicadas. Vuelve pronto.'
              : 'Ninguna actividad coincide con tu búsqueda.'}
          </p>
        )}

        {ponencias.length > 0 && (
          <section aria-labelledby="titulo-ponencias" className="flex flex-col gap-3">
            <h2 id="titulo-ponencias" className="flex items-center gap-2 text-xl font-semibold text-primary">
              <Mic className="size-5 text-ambar" aria-hidden="true" /> Ponencias
              <span className="text-sm font-normal text-on-surface-variant">· incluidas en el pase</span>
            </h2>
            <ul className="flex flex-col gap-3">
              {ponencias.map((p) => {
                const f = bloqueFecha(p.fecha);
                return (
                  <li key={p.id} className="tarjeta flex gap-4 border-l-4 border-l-ambar p-4 sm:p-5">
                    <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded bg-surface-container-low py-2 text-primary" aria-hidden="true">
                      <span className="num font-display text-xl font-bold leading-none">{f.dia}</span>
                      <span className="text-label">{f.mes}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="chip border-secondary-fixed bg-secondary-fixed text-on-secondary-container">
                        <Star className="size-3" aria-hidden="true" /> Ponencia
                      </span>
                      <h3 className="mt-2 text-lg font-semibold leading-snug text-primary">{p.titulo}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-surface-variant">
                        <span className="inline-flex items-center gap-1.5">
                          <UserRoundCheck className="size-4" aria-hidden="true" /> {p.expositor}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-4" aria-hidden="true" /> {fechaCorta(p.fecha)}
                        </span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {talleres.length > 0 && (
          <section aria-labelledby="titulo-talleres" className="flex flex-col gap-3">
            <h2 id="titulo-talleres" className="flex items-center gap-2 text-xl font-semibold text-primary">
              <Wrench className="size-5 text-primary-container" aria-hidden="true" /> Talleres
              <span className="text-sm font-normal text-on-surface-variant">· cupos limitados</span>
            </h2>
            <ul className="flex flex-col gap-3">
              {talleres.map((t) => (
                <li key={t.id} className="tarjeta flex flex-col gap-4 border-l-4 border-l-primary-container p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="chip border-primary-fixed bg-primary-fixed text-primary">Taller práctico</span>
                    {t.agotado ? (
                      <span className="chip border-error-borde bg-error-fondo text-error-texto">Agotado</span>
                    ) : (
                      <span className="chip border-exito-borde bg-exito-fondo normal-case text-exito-texto">
                        <Users className="size-3" aria-hidden="true" />
                        {t.cuposDisponibles === 1 ? '1 cupo disponible' : `${t.cuposDisponibles} cupos disponibles`}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold leading-snug text-primary">{t.titulo}</h3>
                    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-surface-variant">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRoundCheck className="size-4" aria-hidden="true" /> {t.instructores}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-4" aria-hidden="true" /> {fechaCorta(t.fecha)}
                      </span>
                    </p>
                  </div>
                  <div className="flex flex-col justify-between gap-3 border-t border-borde pt-3 sm:flex-row sm:items-center">
                    <dl className="flex gap-6 text-sm">
                      {(['ESTUDIANTE', 'PUBLICO_GENERAL'] as const).map((c) => (
                        <div key={c}>
                          <dt className="text-label uppercase text-on-surface-variant">{NOMBRE_CATEGORIA[c]}</dt>
                          <dd className="num font-semibold text-on-surface">{formatearMonto(t.precios[c])}</dd>
                        </div>
                      ))}
                    </dl>
                    {t.agotado ? (
                      <span className="text-sm text-on-surface-variant">Sin cupos: puedes inscribirte solo al pase.</span>
                    ) : (
                      <Link to={`/registro?taller=${t.id}`} className="btn btn-primario" aria-label={`Inscribirme en «${t.titulo}»`}>
                        Inscribirme <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="flex flex-col gap-6 lg:col-span-4">
        <GuiaParticipante />
        <div className="tarjeta p-6">
          <h2 className="text-lg font-semibold text-primary">Precios del ciclo</h2>
          <table className="mt-4 w-full text-sm">
            <caption className="sr-only">Precios por categoría</caption>
            <thead>
              <tr className="text-label uppercase text-on-surface-variant">
                <th scope="col" className="pb-2 text-left font-semibold">Concepto</th>
                <th scope="col" className="pb-2 text-right font-semibold">Estudiante</th>
                <th scope="col" className="pb-2 text-right font-semibold">Público</th>
              </tr>
            </thead>
            <tbody className="num">
              <tr className="border-t border-borde">
                <th scope="row" className="py-2 text-left font-medium">Pase (ponencias)</th>
                <td className="py-2 text-right">{formatearMonto(catalogo.pase.ESTUDIANTE)}</td>
                <td className="py-2 text-right">{formatearMonto(catalogo.pase.PUBLICO_GENERAL)}</td>
              </tr>
              <tr className="border-t border-borde">
                <th scope="row" className="py-2 text-left font-medium">Cada taller</th>
                <td className="py-2 text-right" colSpan={2}>
                  según el taller
                </td>
              </tr>
            </tbody>
          </table>
          <Link to="/registro" className="btn btn-acento mt-5 w-full">
            Inscribirme <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </div>
  );
}

function GuiaParticipante() {
  const pasos = [
    {
      titulo: 'Inscripción en línea',
      texto: 'Elige tu categoría, completa tus datos (puedes escanear tu DNI) y, si quieres, un taller.',
      clase: 'bg-primary-container text-on-primary',
    },
    {
      titulo: 'Confirmación',
      texto: 'Al confirmar verás el monto calculado por el sistema y el estado «pendiente de pago».',
      clase: 'bg-surface-container-high text-primary',
    },
    {
      titulo: 'Asistencia',
      texto: 'Llega 15 minutos antes y presenta tu DNI físico en el ingreso a cada sala.',
      clase: 'bg-secondary-fixed text-secondary',
    },
  ];
  return (
    <div className="tarjeta p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-primary">
        <UserRoundCheck className="size-5" aria-hidden="true" /> Guía para el participante
      </h2>
      <ol className="mt-5 flex flex-col gap-5">
        {pasos.map((p, i) => (
          <li key={p.titulo} className="flex gap-3">
            <span className={`num flex size-8 shrink-0 items-center justify-center rounded text-sm font-bold ${p.clase}`} aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold">{p.titulo}</p>
              <p className="text-sm text-on-surface-variant">{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
