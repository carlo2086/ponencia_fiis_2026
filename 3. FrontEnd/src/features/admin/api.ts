import { camposInvalidos, solicitar, type CampoInvalido, type Respuesta } from '../../lib/http';

/** Contrato de la API de gestión (TRD §5.2). */

export interface TallerAdmin {
  id: number;
  titulo: string;
  instructores: string;
  fecha: string;
  cupos: number;
  inscritos: number;
  activo: boolean;
  version: number;
  precioEstudiante: string;
  precioPublico: string;
}

export interface PonenciaAdmin {
  id: number;
  titulo: string;
  expositor: string;
  fecha: string;
  activo: boolean;
  version: number;
}

export interface DatosTaller {
  titulo: string;
  instructores: string;
  fecha: string;
  cupos: number | null;
  precioEstudiante: string;
  precioPublico: string;
}

export interface DatosPonencia {
  titulo: string;
  expositor: string;
  fecha: string;
}

export interface Sesion {
  usuario: string;
  rol: string;
}

/** Resultado tipado de toda operación de gestión: los componentes no ven códigos HTTP. */
export type ResultadoAdmin<T> =
  | { tipo: 'ok'; datos: T }
  | { tipo: 'noAutenticado' }
  | { tipo: 'sinPermiso' }
  | { tipo: 'datosInvalidos'; campos: CampoInvalido[] }
  | { tipo: 'inexistente' }
  | { tipo: 'versionDesactualizada' }
  | { tipo: 'cuposMenoresQueInscritos'; inscritos: number }
  | { tipo: 'sinConexion' }
  | { tipo: 'error' };

function traducir<T>(r: Respuesta<T>): ResultadoAdmin<T> {
  if (r.ok) return { tipo: 'ok', datos: r.datos };
  if (r.estado === 0) return { tipo: 'sinConexion' };
  if (r.estado === 401) return { tipo: 'noAutenticado' };
  if (r.estado === 403) return { tipo: 'sinPermiso' };
  switch (r.codigo) {
    case 'DATOS_INVALIDOS':
      return { tipo: 'datosInvalidos', campos: camposInvalidos(r.cuerpo) };
    case 'ACTIVIDAD_INEXISTENTE':
      return { tipo: 'inexistente' };
    case 'VERSION_DESACTUALIZADA':
      return { tipo: 'versionDesactualizada' };
    case 'CUPOS_MENORES_QUE_INSCRITOS':
      return { tipo: 'cuposMenoresQueInscritos', inscritos: Number(r.cuerpo.inscritos ?? 0) };
    default:
      return { tipo: 'error' };
  }
}

// --- Sesión ---

export type ResultadoInicio =
  | { tipo: 'ok'; sesion: Sesion }
  | { tipo: 'credencialesInvalidas' }
  | { tipo: 'sinConexion' }
  | { tipo: 'error' };

export async function consultarSesion(): Promise<ResultadoAdmin<Sesion>> {
  return traducir(await solicitar<Sesion>('GET', '/api/admin/sesion'));
}

export async function iniciarSesion(usuario: string, contrasena: string): Promise<ResultadoInicio> {
  const r = await solicitar<Sesion>('POST', '/api/admin/sesion', { usuario, contrasena }, { csrf: true });
  if (r.ok) return { tipo: 'ok', sesion: r.datos };
  if (r.estado === 0) return { tipo: 'sinConexion' };
  if (r.estado === 401) return { tipo: 'credencialesInvalidas' };
  return { tipo: 'error' };
}

export async function cerrarSesion(): Promise<void> {
  await solicitar<void>('DELETE', '/api/admin/sesion', undefined, { csrf: true });
}

// --- Talleres ---

function consulta(activo: boolean | null): string {
  return activo === null ? '' : `?activo=${activo}`;
}

export async function listarTalleres(activo: boolean | null = null) {
  return traducir(await solicitar<TallerAdmin[]>('GET', `/api/admin/talleres${consulta(activo)}`));
}

export async function crearTaller(d: DatosTaller) {
  return traducir(await solicitar<TallerAdmin>('POST', '/api/admin/talleres', d, { csrf: true }));
}

export async function editarTaller(id: number, d: DatosTaller, version: number) {
  return traducir(await solicitar<TallerAdmin>('PUT', `/api/admin/talleres/${id}`, { ...d, version }, { csrf: true }));
}

export async function cambiarEstadoTaller(id: number, activo: boolean, version?: number) {
  return traducir(
    await solicitar<TallerAdmin>('PATCH', `/api/admin/talleres/${id}/estado`, { activo, version }, { csrf: true }),
  );
}

// --- Ponencias ---

export async function listarPonencias(activo: boolean | null = null) {
  return traducir(await solicitar<PonenciaAdmin[]>('GET', `/api/admin/ponencias${consulta(activo)}`));
}

export async function crearPonencia(d: DatosPonencia) {
  return traducir(await solicitar<PonenciaAdmin>('POST', '/api/admin/ponencias', d, { csrf: true }));
}

export async function editarPonencia(id: number, d: DatosPonencia, version: number) {
  return traducir(await solicitar<PonenciaAdmin>('PUT', `/api/admin/ponencias/${id}`, { ...d, version }, { csrf: true }));
}

export async function cambiarEstadoPonencia(id: number, activo: boolean, version?: number) {
  return traducir(
    await solicitar<PonenciaAdmin>('PATCH', `/api/admin/ponencias/${id}/estado`, { activo, version }, { csrf: true }),
  );
}
