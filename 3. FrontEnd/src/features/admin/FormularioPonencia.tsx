import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { erroresPorCampo } from '../../lib/http';
import { useEnfocarTrasRender } from '../../lib/useEnfocarTrasRender';
import { crearPonencia, editarPonencia, listarPonencias, type PonenciaAdmin, type ResultadoAdmin } from './api';
import { AvisoConflicto, mensajeGeneral, type Problema } from './AvisoConflicto';
import { CampoAdmin } from './CampoAdmin';
import { validarFecha, validarTexto } from './validacion';

interface Props {
  inicial?: PonenciaAdmin;
  onGuardado: (p: PonenciaAdmin) => void;
  onCancelar: () => void;
  onSesionExpirada: () => void;
}

interface Borrador {
  titulo: string;
  expositor: string;
  fecha: string;
}

const ETIQUETAS: Record<keyof Borrador, string> = { titulo: 'Título', expositor: 'Expositor', fecha: 'Fecha' };

function aBorrador(p?: PonenciaAdmin): Borrador {
  return { titulo: p?.titulo ?? '', expositor: p?.expositor ?? '', fecha: p?.fecha ?? '' };
}

function validar(b: Borrador): Record<string, string> {
  const e: Record<string, string | null> = {
    titulo: validarTexto(b.titulo, 200, 'El título'),
    expositor: validarTexto(b.expositor, 200, 'El expositor'),
    fecha: validarFecha(b.fecha),
  };
  return Object.fromEntries(Object.entries(e).filter((par): par is [string, string] => par[1] !== null));
}

export function FormularioPonencia({ inicial, onGuardado, onCancelar, onSesionExpirada }: Props) {
  const [borrador, setBorrador] = useState<Borrador>(() => aBorrador(inicial));
  const [version, setVersion] = useState(inicial?.version ?? 0);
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
    if (primero) enfocarTrasRender(`ponencia-${primero}`);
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
    const datos = { titulo: borrador.titulo.trim(), expositor: borrador.expositor.trim(), fecha: borrador.fecha };
    setGuardando(true);
    const r = edicion ? await editarPonencia(inicial.id, datos, version) : await crearPonencia(datos);
    setGuardando(false);
    atender(r);
  }

  function atender(r: ResultadoAdmin<PonenciaAdmin>) {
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
      case 'versionDesactualizada':
        setProblema({ tipo: 'version' });
        return;
      case 'inexistente':
        setProblema({ tipo: 'inexistente' });
        return;
      case 'cuposMenoresQueInscritos':
        setProblema({ tipo: 'general', mensaje: mensajeGeneral('error') });
        return;
      default:
        setProblema({ tipo: 'general', mensaje: mensajeGeneral(r.tipo) });
    }
  }

  async function recargar() {
    if (!inicial) return;
    setRecargando(true);
    const r = await listarPonencias();
    setRecargando(false);
    if (r.tipo === 'noAutenticado') return onSesionExpirada();
    if (r.tipo !== 'ok') return setProblema({ tipo: 'general', mensaje: mensajeGeneral(r.tipo === 'sinConexion' ? 'sinConexion' : 'error') });
    const actual = r.datos.find((p) => p.id === inicial.id);
    if (!actual) return setProblema({ tipo: 'inexistente' });
    const vigente = aBorrador(actual);
    const diferencias = (Object.keys(ETIQUETAS) as (keyof Borrador)[])
      .filter((c) => vigente[c] !== borrador[c].trim())
      .map((c) => ({ campo: ETIQUETAS[c], actual: vigente[c] }));
    setVersion(actual.version);
    setProblema({ tipo: 'recargada', version: actual.version, diferencias });
  }

  return (
    <form onSubmit={guardar} noValidate className="flex flex-col gap-4">
      <CampoAdmin
        id="ponencia-titulo"
        etiqueta="Título"
        valor={borrador.titulo}
        onCambio={(v) => cambiar('titulo', v)}
        error={errores.titulo}
        maxLength={200}
        disabled={guardando}
      />
      <CampoAdmin
        id="ponencia-expositor"
        etiqueta="Expositor"
        valor={borrador.expositor}
        onCambio={(v) => cambiar('expositor', v)}
        error={errores.expositor}
        maxLength={200}
        disabled={guardando}
      />
      <CampoAdmin
        id="ponencia-fecha"
        etiqueta="Fecha"
        type="date"
        valor={borrador.fecha}
        onCambio={(v) => cambiar('fecha', v)}
        error={errores.fecha}
        disabled={guardando}
        className="sm:max-w-xs"
      />

      <AvisoConflicto problema={problema} recargando={recargando} onRecargar={recargar} />

      <div className="flex flex-col-reverse gap-2 border-t border-borde pt-4 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancelar} disabled={guardando} className="btn btn-fantasma">
          Cancelar
        </button>
        <button type="submit" disabled={guardando} aria-busy={guardando} className="btn btn-primario">
          {guardando && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          {guardando ? 'Guardando…' : edicion ? 'Guardar cambios' : 'Registrar ponencia'}
        </button>
      </div>
    </form>
  );
}
