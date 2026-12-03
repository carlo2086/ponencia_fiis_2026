import { useState, type FormEvent, type ReactNode } from 'react';
import { AtSign, CircleAlert, Loader2, ShieldCheck, Ticket, User } from 'lucide-react';
import { erroresPorCampo } from '../../lib/http';
import { useEnfocarTrasRender } from '../../lib/useEnfocarTrasRender';
import { formatearMonto } from '../../lib/formato';
import type { Catalogo, Categoria } from '../catalogo/tipos';
import { inscribir, type ResultadoInscripcion } from './api';
import { CampoDni } from './CampoDni';
import { SelectorCategoria } from './SelectorCategoria';
import { SelectorTaller, totalReferencial } from './SelectorTaller';
import { validarInscripcion, type DatosFormulario } from './validacion';

export interface InscripcionCreada {
  inscripcionId: number;
  monto: string;
  estado: string;
  categoria: Categoria;
  tallerTitulo: string | null;
}

interface Props {
  catalogo: Catalogo;
  tallerInicial?: number | null;
  onCreada: (r: InscripcionCreada) => void;
  /** Se invoca cuando el servidor indica que el catálogo mostrado quedó desactualizado. */
  onRecargarCatalogo: () => void;
}

type Problema = { tipo: 'taller'; mensaje: string } | { tipo: 'general'; mensaje: string } | null;

/** Orden de foco ante errores: el primer campo inválido recibe el foco. */
const ORDEN_CAMPOS = ['dni', 'nombres', 'correo', 'codigoUniversitario', 'taller', 'aceptaAviso'] as const;

/** Nombres de campo del servidor → nombres del formulario. */
const CAMPO_SERVIDOR: Record<string, string> = { tallerId: 'taller' };

export function FormularioInscripcion({ catalogo, tallerInicial = null, onCreada, onRecargarCatalogo }: Props) {
  const [datos, setDatos] = useState<DatosFormulario>({
    dni: '',
    nombres: '',
    correo: '',
    categoria: 'ESTUDIANTE',
    codigoUniversitario: '',
    tallerId: catalogo.talleres.some((t) => t.id === tallerInicial && !t.agotado) ? tallerInicial : null,
    aceptaAviso: false,
  });
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [problema, setProblema] = useState<Problema>(null);
  const [enviando, setEnviando] = useState(false);
  const enfocar = useEnfocarTrasRender();

  function cambiar<K extends keyof DatosFormulario>(campo: K, valor: DatosFormulario[K]) {
    setDatos((d) => ({ ...d, [campo]: valor }));
    const clave = campo === 'tallerId' ? 'taller' : campo;
    if (errores[clave]) setErrores(({ [clave]: _, ...resto }) => resto);
    if (campo === 'tallerId' && problema?.tipo === 'taller') setProblema(null);
  }

  function enfocarPrimerError(e: Record<string, string>) {
    const primero = ORDEN_CAMPOS.find((c) => e[c]);
    if (!primero) return;
    enfocar(
      primero === 'taller'
        ? () =>
            document.querySelector<HTMLInputElement>('input[name="taller"]:checked') ??
            document.querySelector<HTMLInputElement>('input[name="taller"]:not(:disabled)')
        : primero,
    );
  }

  async function enviar(ev: FormEvent) {
    ev.preventDefault();
    if (enviando) return;
    setProblema(null);

    const e = validarInscripcion(datos);
    const taller = catalogo.talleres.find((t) => t.id === datos.tallerId);
    if (datos.tallerId !== null && (!taller || taller.agotado)) {
      e.taller = 'Este taller ya no está disponible. Elige otro o inscríbete solo al pase.';
    }
    setErrores(e);
    if (Object.keys(e).length > 0) {
      enfocarPrimerError(e);
      return;
    }

    setEnviando(true);
    const r = await inscribir({
      dni: datos.dni,
      nombres: datos.nombres.trim(),
      correo: datos.correo.trim(),
      categoria: datos.categoria,
      codigoUniversitario: datos.codigoUniversitario.trim(),
      ...(datos.tallerId !== null ? { tallerId: datos.tallerId } : {}),
    });
    setEnviando(false);
    atenderResultado(r, taller?.titulo ?? null);
  }

  function atenderResultado(r: ResultadoInscripcion, tallerTitulo: string | null) {
    switch (r.tipo) {
      case 'creada':
        onCreada({ inscripcionId: r.inscripcionId, monto: r.monto, estado: r.estado, categoria: datos.categoria, tallerTitulo });
        return;
      case 'datosInvalidos': {
        const mapa = Object.fromEntries(
          Object.entries(erroresPorCampo(r.campos)).map(([campo, motivo]) => [CAMPO_SERVIDOR[campo] ?? campo, motivo]),
        );
        setErrores(mapa);
        if (Object.keys(mapa).length > 0) enfocarPrimerError(mapa);
        else setProblema({ tipo: 'general', mensaje: 'Algunos datos no son válidos. Revísalos e inténtalo de nuevo.' });
        return;
      }
      case 'cuentaExistente':
        setProblema({
          tipo: 'general',
          mensaje: 'Ya existe una inscripción con ese DNI o ese correo. Si crees que es un error, acércate a la mesa de ayuda.',
        });
        return;
      case 'sinCupos':
        setProblema({
          tipo: 'taller',
          mensaje: 'El taller se quedó sin cupos mientras completabas el formulario. Elige otro taller o inscríbete solo al pase.',
        });
        onRecargarCatalogo();
        return;
      case 'tallerInactivo':
      case 'tallerInexistente':
        setProblema({
          tipo: 'taller',
          mensaje: 'Este taller ya no está disponible. Elige otro taller o inscríbete solo al pase.',
        });
        onRecargarCatalogo();
        return;
      case 'sinConexion':
        setProblema({ tipo: 'general', mensaje: 'No pudimos conectar con el servidor. Tus datos se conservan; inténtalo de nuevo.' });
        return;
      case 'error':
        setProblema({ tipo: 'general', mensaje: 'Ocurrió un error inesperado. Tus datos se conservan; inténtalo de nuevo en unos segundos.' });
        return;
    }
  }

  const total = totalReferencial(catalogo, datos.categoria, datos.tallerId);
  const hayErrores = Object.keys(errores).length > 0;

  return (
    <form onSubmit={enviar} noValidate aria-describedby="aviso-errores" className="flex flex-col gap-6">
      <div id="aviso-errores" role="alert" className="empty:hidden">
        {hayErrores && (
          <p className="flex items-center gap-2 rounded border border-error-borde bg-error-fondo px-3 py-2 text-sm text-error-texto">
            <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
            Revisa los campos marcados: {Object.keys(errores).length === 1 ? 'hay 1 error' : `hay ${Object.keys(errores).length} errores`}.
          </p>
        )}
      </div>

      <SelectorCategoria
        categoria={datos.categoria}
        onCategoria={(c) => cambiar('categoria', c)}
        codigo={datos.codigoUniversitario}
        onCodigo={(v) => cambiar('codigoUniversitario', v)}
        pase={catalogo.pase}
        errorCodigo={errores.codigoUniversitario}
        deshabilitado={enviando}
      />

      <CampoDni valor={datos.dni} onCambio={(v) => cambiar('dni', v)} error={errores.dni} deshabilitado={enviando} />

      <Campo
        id="nombres"
        etiqueta="Nombres y apellidos completos"
        icono={<User className="size-5" aria-hidden="true" />}
        valor={datos.nombres}
        onCambio={(v) => cambiar('nombres', v)}
        error={errores.nombres}
        autoComplete="name"
        maxLength={100}
        deshabilitado={enviando}
      />

      <Campo
        id="correo"
        etiqueta="Correo electrónico"
        tipo="email"
        icono={<AtSign className="size-5" aria-hidden="true" />}
        valor={datos.correo}
        onCambio={(v) => cambiar('correo', v)}
        error={errores.correo}
        ayuda="Un solo registro por correo y por DNI."
        autoComplete="email"
        maxLength={254}
        deshabilitado={enviando}
      />

      <SelectorTaller
        talleres={catalogo.talleres}
        categoria={datos.categoria}
        seleccionado={datos.tallerId}
        onSeleccion={(id) => cambiar('tallerId', id)}
        error={errores.taller}
        deshabilitado={enviando}
      />

      {problema?.tipo === 'taller' && (
        <div role="alert" className="flex flex-col gap-3 rounded border border-aviso-borde bg-aviso-fondo p-3 text-sm text-aviso-texto">
          <p className="flex items-start gap-2">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {problema.mensaje}
          </p>
          <div>
            <button type="button" className="btn btn-secundario min-h-9 text-xs" onClick={() => cambiar('tallerId', null)}>
              <Ticket className="size-4" aria-hidden="true" /> Inscribirme solo al pase
            </button>
          </div>
        </div>
      )}

      <div className="rounded border border-borde bg-surface-container-low p-3">
        <label className="flex items-start gap-3 text-sm">
          <input
            id="aceptaAviso"
            type="checkbox"
            checked={datos.aceptaAviso}
            onChange={(e) => cambiar('aceptaAviso', e.target.checked)}
            disabled={enviando}
            aria-invalid={errores.aceptaAviso ? true : undefined}
            aria-describedby="aviso-datos"
            className="mt-1 size-4 accent-primary-container"
          />
          <span>
            <span className="font-semibold">He leído y acepto el aviso de tratamiento de datos personales.</span>
            <span id="aviso-datos" className="mt-1 flex items-start gap-1.5 text-xs text-on-surface-variant">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary-container" aria-hidden="true" />
              <span>
                Tu DNI, nombres, correo y, si eres estudiante, tu código universitario se usarán solo para gestionar tu
                inscripción al VIII Ciclo de Conferencias y Talleres FIIS 2026, conforme a la Ley N.° 29733 de Protección
                de Datos Personales. Responsable: Facultad de Ingeniería en Informática y Sistemas, UNAS.
              </span>
            </span>
          </span>
        </label>
        {errores.aceptaAviso && <p className="mt-2 text-sm text-error">{errores.aceptaAviso}</p>}
      </div>

      {problema?.tipo === 'general' && (
        <p role="alert" className="flex items-start gap-2 rounded border border-error-borde bg-error-fondo px-3 py-2 text-sm text-error-texto">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {problema.mensaje}
        </p>
      )}

      <div className="flex flex-col gap-3">
        <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="text-on-surface-variant">Total de referencia</span>
          <span className="num font-display text-xl font-bold text-primary">{formatearMonto(total)}</span>
        </p>
        <p className="text-xs text-on-surface-variant">El monto definitivo lo calcula el sistema al confirmar tu inscripción.</p>
        <button type="submit" disabled={enviando} aria-busy={enviando} className="btn btn-primario min-h-13 w-full text-base">
          {enviando ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Enviando…
            </>
          ) : (
            'Confirmar inscripción'
          )}
        </button>
      </div>
    </form>
  );
}

function Campo({
  id,
  etiqueta,
  icono,
  valor,
  onCambio,
  error,
  ayuda,
  tipo = 'text',
  autoComplete,
  maxLength,
  deshabilitado,
}: {
  id: string;
  etiqueta: string;
  icono: ReactNode;
  valor: string;
  onCambio: (v: string) => void;
  error?: string;
  ayuda?: string;
  tipo?: string;
  autoComplete?: string;
  maxLength?: number;
  deshabilitado?: boolean;
}) {
  const descripcion = [ayuda ? `${id}-ayuda` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div>
      <label htmlFor={id} className="etiqueta">
        {etiqueta} <span className="text-error" aria-hidden="true">*</span>
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">{icono}</span>
        <input
          id={id}
          name={id}
          type={tipo}
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          autoComplete={autoComplete}
          maxLength={maxLength}
          disabled={deshabilitado}
          aria-invalid={error ? true : undefined}
          aria-describedby={descripcion}
          className="campo pl-11"
        />
      </div>
      {ayuda && (
        <p id={`${id}-ayuda`} className="mt-1 text-xs text-on-surface-variant">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
