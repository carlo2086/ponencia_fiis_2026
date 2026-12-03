import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Loader2, RefreshCw } from 'lucide-react';
import { Dialogo } from '../../components/Dialogo';
import {
  cambiarEstadoPonencia,
  cambiarEstadoTaller,
  listarPonencias,
  listarTalleres,
  type PonenciaAdmin,
  type ResultadoAdmin,
  type TallerAdmin,
} from './api';
import { mensajeGeneral } from './AvisoConflicto';
import { ConfirmarCambioEstado } from './ConfirmarCambioEstado';
import { FormularioPonencia } from './FormularioPonencia';
import { FormularioTaller } from './FormularioTaller';
import { ListaActividades, type FiltroEstado, type Pestana } from './ListaActividades';
import { ResumenOcupacion } from './ResumenOcupacion';

interface Props {
  onSesionExpirada: () => void;
}

type Formulario = { tipo: 'taller'; inicial?: TallerAdmin } | { tipo: 'ponencia'; inicial?: PonenciaAdmin } | null;
type Confirmacion = { tipo: 'taller'; actividad: TallerAdmin } | { tipo: 'ponencia'; actividad: PonenciaAdmin } | null;
type Carga = { tipo: 'cargando' } | { tipo: 'error'; mensaje: string } | { tipo: 'listo' };

function reemplazar<T extends { id: number }>(lista: T[], item: T): T[] {
  return lista.some((x) => x.id === item.id) ? lista.map((x) => (x.id === item.id ? item : x)) : [...lista, item];
}

/** Compone lista, formularios y confirmación del panel del organizador (Plan, fase 8). */
export function PanelGestion({ onSesionExpirada }: Props) {
  const [talleres, setTalleres] = useState<TallerAdmin[]>([]);
  const [ponencias, setPonencias] = useState<PonenciaAdmin[]>([]);
  const [carga, setCarga] = useState<Carga>({ tipo: 'cargando' });
  const [pestana, setPestana] = useState<Pestana>('talleres');
  const [filtro, setFiltro] = useState<FiltroEstado>('todas');
  const [formulario, setFormulario] = useState<Formulario>(null);
  const [confirmacion, setConfirmacion] = useState<Confirmacion>(null);
  const [pendiente, setPendiente] = useState(false);
  const [errorEstado, setErrorEstado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCarga({ tipo: 'cargando' });
    const [t, p] = await Promise.all([listarTalleres(), listarPonencias()]);
    if (t.tipo === 'noAutenticado' || p.tipo === 'noAutenticado') return onSesionExpirada();
    if (t.tipo !== 'ok' || p.tipo !== 'ok') {
      const tipo = t.tipo === 'sinConexion' || p.tipo === 'sinConexion' ? 'sinConexion' : t.tipo === 'sinPermiso' ? 'sinPermiso' : 'error';
      return setCarga({ tipo: 'error', mensaje: mensajeGeneral(tipo) });
    }
    setTalleres(t.datos);
    setPonencias(p.datos);
    setCarga({ tipo: 'listo' });
  }, [onSesionExpirada]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  function abrirNuevo() {
    setAviso(null);
    setFormulario(pestana === 'talleres' ? { tipo: 'taller' } : { tipo: 'ponencia' });
  }

  function tallerGuardado(t: TallerAdmin, eraAlta: boolean) {
    setTalleres((l) => reemplazar(l, t));
    setFormulario(null);
    setAviso(eraAlta ? `Taller «${t.titulo}» registrado y activo: ya aparece en el catálogo público.` : `Cambios de «${t.titulo}» guardados (versión ${t.version}).`);
  }

  function ponenciaGuardada(p: PonenciaAdmin, eraAlta: boolean) {
    setPonencias((l) => reemplazar(l, p));
    setFormulario(null);
    setAviso(eraAlta ? `Ponencia «${p.titulo}» registrada y activa: ya aparece en el catálogo público.` : `Cambios de «${p.titulo}» guardados (versión ${p.version}).`);
  }

  function pedirCambioEstado(c: NonNullable<Confirmacion>) {
    setAviso(null);
    setErrorEstado(null);
    setConfirmacion(c);
  }

  async function confirmarEstado() {
    if (!confirmacion) return;
    const { actividad } = confirmacion;
    const activar = !actividad.activo;
    setPendiente(true);
    setErrorEstado(null);
    let r: ResultadoAdmin<TallerAdmin | PonenciaAdmin>;
    if (confirmacion.tipo === 'taller') {
      const rt = await cambiarEstadoTaller(actividad.id, activar, actividad.version);
      if (rt.tipo === 'ok') setTalleres((l) => reemplazar(l, rt.datos));
      r = rt;
    } else {
      const rp = await cambiarEstadoPonencia(actividad.id, activar, actividad.version);
      if (rp.tipo === 'ok') setPonencias((l) => reemplazar(l, rp.datos));
      r = rp;
    }
    setPendiente(false);

    switch (r.tipo) {
      case 'ok': {
        setConfirmacion(null);
        const nombre = confirmacion.tipo === 'taller' ? 'Taller' : 'Ponencia';
        const sufijo = confirmacion.tipo === 'taller' ? 'o' : 'a';
        const extra =
          'inscritos' in r.datos && !activar && r.datos.inscritos > 0
            ? ` Conserva ${r.datos.inscritos} inscrito${r.datos.inscritos === 1 ? '' : 's'}.`
            : '';
        setAviso(`${nombre} «${r.datos.titulo}» ${activar ? `reactivad${sufijo}: vuelve al catálogo público.` : `desactivad${sufijo}: ya no aparece en el catálogo público.`}${extra}`);
        return;
      }
      case 'noAutenticado':
        setConfirmacion(null);
        onSesionExpirada();
        return;
      case 'inexistente':
        setErrorEstado('Esta actividad ya no existe. Cierra el diálogo y actualiza la lista.');
        return;
      case 'sinPermiso':
      case 'sinConexion':
        setErrorEstado(mensajeGeneral(r.tipo));
        return;
      default:
        setErrorEstado(mensajeGeneral('error'));
    }
  }

  if (carga.tipo === 'cargando' && talleres.length === 0 && ponencias.length === 0) {
    return (
      <p role="status" className="flex items-center justify-center gap-2 py-20 text-on-surface-variant">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Cargando actividades…
      </p>
    );
  }

  if (carga.tipo === 'error') {
    return (
      <div role="alert" className="tarjeta mx-auto flex max-w-lg flex-col items-center gap-4 p-8 text-center">
        <CircleAlert className="size-8 text-error" aria-hidden="true" />
        <p>{carga.mensaje}</p>
        <button type="button" onClick={() => void cargar()} className="btn btn-secundario">
          <RefreshCw className="size-4" aria-hidden="true" /> Reintentar
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div role="status" aria-live="polite" className="empty:hidden">
        {aviso && (
          <p className="flex items-start gap-2 rounded border border-exito-borde bg-exito-fondo px-4 py-3 text-sm text-exito-texto">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">{aviso}</span>
            <button type="button" onClick={() => setAviso(null)} className="text-xs font-semibold underline">
              Ocultar
            </button>
          </p>
        )}
      </div>

      <ResumenOcupacion talleres={talleres} ponencias={ponencias} />

      <div className="flex justify-end">
        <button type="button" onClick={() => void cargar()} className="btn btn-fantasma min-h-9 text-xs" disabled={carga.tipo === 'cargando'}>
          <RefreshCw className={`size-4 ${carga.tipo === 'cargando' ? 'animate-spin' : ''}`} aria-hidden="true" /> Actualizar lista
        </button>
      </div>

      <ListaActividades
        pestana={pestana}
        onPestana={setPestana}
        filtro={filtro}
        onFiltro={setFiltro}
        talleres={talleres}
        ponencias={ponencias}
        onNuevo={abrirNuevo}
        onEditarTaller={(t) => {
          setAviso(null);
          setFormulario({ tipo: 'taller', inicial: t });
        }}
        onEditarPonencia={(p) => {
          setAviso(null);
          setFormulario({ tipo: 'ponencia', inicial: p });
        }}
        onEstadoTaller={(t) => pedirCambioEstado({ tipo: 'taller', actividad: t })}
        onEstadoPonencia={(p) => pedirCambioEstado({ tipo: 'ponencia', actividad: p })}
      />

      {formulario?.tipo === 'taller' && (
        <Dialogo
          titulo={formulario.inicial ? 'Editar taller' : 'Nuevo taller'}
          descripcion={formulario.inicial ? `Versión ${formulario.inicial.version}` : 'Nace activo y con 0 inscritos.'}
          onCerrar={() => setFormulario(null)}
        >
          <FormularioTaller
            inicial={formulario.inicial}
            onGuardado={(t) => tallerGuardado(t, !formulario.inicial)}
            onCancelar={() => setFormulario(null)}
            onSesionExpirada={onSesionExpirada}
          />
        </Dialogo>
      )}

      {formulario?.tipo === 'ponencia' && (
        <Dialogo
          titulo={formulario.inicial ? 'Editar ponencia' : 'Nueva ponencia'}
          descripcion={formulario.inicial ? `Versión ${formulario.inicial.version}` : 'Nace activa.'}
          onCerrar={() => setFormulario(null)}
        >
          <FormularioPonencia
            inicial={formulario.inicial}
            onGuardado={(p) => ponenciaGuardada(p, !formulario.inicial)}
            onCancelar={() => setFormulario(null)}
            onSesionExpirada={onSesionExpirada}
          />
        </Dialogo>
      )}

      {confirmacion && (
        <ConfirmarCambioEstado
          tipo={confirmacion.tipo}
          titulo={confirmacion.actividad.titulo}
          activar={!confirmacion.actividad.activo}
          inscritos={confirmacion.tipo === 'taller' ? confirmacion.actividad.inscritos : undefined}
          pendiente={pendiente}
          error={errorEstado}
          onConfirmar={() => void confirmarEstado()}
          onCancelar={() => setConfirmacion(null)}
        />
      )}
    </div>
  );
}
