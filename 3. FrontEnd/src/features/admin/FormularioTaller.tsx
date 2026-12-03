import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { erroresPorCampo } from '../../lib/http';
import { useEnfocarTrasRender } from '../../lib/useEnfocarTrasRender';
import { formatearMonto } from '../../lib/formato';
import { crearTaller, editarTaller, listarTalleres, type DatosTaller, type ResultadoAdmin, type TallerAdmin } from './api';
import { AvisoConflicto, mensajeGeneral, type Problema } from './AvisoConflicto';
import { CampoAdmin } from './CampoAdmin';
import { CUPOS_MAXIMO, normalizarPrecio, validarCupos, validarFecha, validarPrecio, validarTexto } from './validacion';

interface Props {
  /** Sin `inicial` es un alta; con `inicial`, una edición que envía su `version`. */
  inicial?: TallerAdmin;
  onGuardado: (t: TallerAdmin) => void;
  onCancelar: () => void;
  onSesionExpirada: () => void;
}

interface Borrador {
  titulo: string;
  instructores: string;
  fecha: string;
  cupos: string;
  precioEstudiante: string;
  precioPublico: string;
}

const ETIQUETAS: Record<keyof Borrador, string> = {
  titulo: 'Título',
  instructores: 'Instructores',
  fecha: 'Fecha',
  cupos: 'Cupos',
  precioEstudiante: 'Precio estudiante',
  precioPublico: 'Precio público',
};

function aBorrador(t?: TallerAdmin): Borrador {
  return {
    titulo: t?.titulo ?? '',
    instructores: t?.instructores ?? '',
    fecha: t?.fecha ?? '',
    cupos: t ? String(t.cupos) : '',
    precioEstudiante: t?.precioEstudiante ?? '30.00',
    precioPublico: t?.precioPublico ?? '40.00',
  };
}

function validar(b: Borrador): Record<string, string> {
  const e: Record<string, string | null> = {
    titulo: validarTexto(b.titulo, 200, 'El título'),
    instructores: validarTexto(b.instructores, 300, 'Los instructores'),
    fecha: validarFecha(b.fecha),
    cupos: validarCupos(b.cupos),
    precioEstudiante: validarPrecio(b.precioEstudiante),
    precioPublico: validarPrecio(b.precioPublico),
  };
  return Object.fromEntries(Object.entries(e).filter((par): par is [string, string] => par[1] !== null));
}

export function FormularioTaller({ inicial, onGuardado, onCancelar, onSesionExpirada }: Props) {
  const [borrador, setBorrador] = useState<Borrador>(() => aBorrador(inicial));
  const [version, setVersion] = useState(inicial?.version ?? 0);
  const [inscritos, setInscritos] = useState(inicial?.inscritos ?? 0);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [problema, setProblema] = useState<Problema>(null);
  const [guardando, setGuardando] = useState(false);
  const [recargando, setRecargando] = useState(false);
  const enfocarTrasRender = useEnfocarTrasRender();
  const edicion = inicial !== undefined;

  function cambiar(campo: keyof Borrador, valor: string) {
    setBorrador((b) => ({ ...b, [campo]: valor }));
    if (errores[campo]) setErrores(({ [campo]: _, ...resto }) => resto);
  }

  function enfocar(e: Record<string, string>) {
    const primero = (Object.keys(ETIQUETAS) as (keyof Borrador)[]).find((c) => e[c]);
    if (primero) enfocarTrasRender(`taller-${primero}`);
  }

  async function guardar(ev: FormEvent) {
    ev.preventDefault();
    if (guardando) return;
    const e = validar(borrador);
    setErrores(e);
    if (Object.keys(e).length > 0) {
      enfocar(e);
      return;
    }
    if (problema?.tipo !== 'recargada') setProblema(null);

    const datos: DatosTaller = {
      titulo: borrador.titulo.trim(),
      instructores: borrador.instructores.trim(),
      fecha: borrador.fecha,
      cupos: Number(borrador.cupos),
      precioEstudiante: normalizarPrecio(borrador.precioEstudiante),
      precioPublico: normalizarPrecio(borrador.precioPublico),
    };
    setGuardando(true);
    const r = edicion ? await editarTaller(inicial.id, datos, version) : await crearTaller(datos);
    setGuardando(false);
    atender(r);
  }

  function atender(r: ResultadoAdmin<TallerAdmin>) {
    switch (r.tipo) {
      case 'ok':
        onGuardado(r.datos);
        return;
      case 'noAutenticado':
        onSesionExpirada();
        return;
      case 'datosInvalidos': {
        const mapa = erroresPorCampo(r.campos);
        setErrores(mapa);
        if (Object.keys(mapa).length > 0) enfocar(mapa);
        else setProblema({ tipo: 'general', mensaje: 'Hay datos no válidos. Revisa el formulario.' });
        return;
      }
      case 'cuposMenoresQueInscritos':
        setInscritos(r.inscritos);
        setErrores({
          cupos: `El taller ya tiene ${r.inscritos} inscritos: el cupo no puede ser menor que ${r.inscritos}. No se guardó ningún cambio.`,
        });
        enfocarTrasRender('taller-cupos');
        return;
      case 'versionDesactualizada':
        setProblema({ tipo: 'version' });
        return;
      case 'inexistente':
        setProblema({ tipo: 'inexistente' });
        return;
      default:
        setProblema({ tipo: 'general', mensaje: mensajeGeneral(r.tipo) });
    }
  }

  /** Trae la versión vigente sin tocar el borrador y muestra en qué difiere. */
  async function recargar() {
    if (!inicial) return;
    setRecargando(true);
    const r = await listarTalleres();
    setRecargando(false);
    if (r.tipo === 'noAutenticado') return onSesionExpirada();
    if (r.tipo !== 'ok') return setProblema({ tipo: 'general', mensaje: mensajeGeneral(r.tipo === 'sinConexion' ? 'sinConexion' : 'error') });
    const actual = r.datos.find((t) => t.id === inicial.id);
    if (!actual) return setProblema({ tipo: 'inexistente' });
    const vigente = aBorrador(actual);
    const diferencias = (Object.keys(ETIQUETAS) as (keyof Borrador)[])
      .filter((c) => vigente[c] !== borrador[c].trim())
      .map((c) => ({
        campo: ETIQUETAS[c],
        actual: c.startsWith('precio') ? formatearMonto(vigente[c]) : vigente[c],
      }));
    setVersion(actual.version);
    setInscritos(actual.inscritos);
    setProblema({ tipo: 'recargada', version: actual.version, diferencias });
  }

  return (
    <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
      <CampoAdmin
        id="taller-titulo"
        etiqueta="Título"
        valor={borrador.titulo}
        onCambio={(v) => cambiar('titulo', v)}
        error={errores.titulo}
        maxLength={200}
        disabled={guardando}
      />
      <CampoAdmin
        id="taller-instructores"
        etiqueta="Instructores"
        valor={borrador.instructores}
        onCambio={(v) => cambiar('instructores', v)}
        error={errores.instructores}
        maxLength={300}
        disabled={guardando}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <CampoAdmin
          id="taller-fecha"
          etiqueta="Fecha"
          type="date"
          valor={borrador.fecha}
          onCambio={(v) => cambiar('fecha', v)}
          error={errores.fecha}
          disabled={guardando}
        />
        <CampoAdmin
          id="taller-cupos"
          etiqueta="Cupos"
          inputMode="numeric"
          valor={borrador.cupos}
          onCambio={(v) => cambiar('cupos', v)}
          error={errores.cupos}
          ayuda={edicion ? `Inscritos actuales: ${inscritos}. El cupo no puede ser menor.` : `Entre 1 y ${CUPOS_MAXIMO}.`}
          disabled={guardando}
        />
        <CampoAdmin
          id="taller-precioEstudiante"
          etiqueta="Precio estudiante"
          prefijo="S/"
          inputMode="decimal"
          valor={borrador.precioEstudiante}
          onCambio={(v) => cambiar('precioEstudiante', v)}
          error={errores.precioEstudiante}
          disabled={guardando}
        />
        <CampoAdmin
          id="taller-precioPublico"
          etiqueta="Precio público general"
          prefijo="S/"
          inputMode="decimal"
          valor={borrador.precioPublico}
          onCambio={(v) => cambiar('precioPublico', v)}
          error={errores.precioPublico}
          disabled={guardando}
        />
      </div>
      {edicion && (
        <p className="text-xs text-on-surface-variant">
          Un cambio de precio solo afecta a las inscripciones futuras; las existentes conservan su monto.
        </p>
      )}

      <AvisoConflicto problema={problema} recargando={recargando} onRecargar={recargar} />

      <div className="flex flex-col-reverse gap-2 border-t border-borde pt-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} disabled={guardando} className="btn btn-fantasma">
          Cancelar
        </button>
        <button type="submit" disabled={guardando} aria-busy={guardando} className="btn btn-primario">
          {guardando && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {guardando ? 'Guardando…' : edicion ? 'Guardar cambios' : 'Registrar taller'}
        </button>
      </div>
    </form>
  );
}
