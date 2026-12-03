import { camposInvalidos, solicitar, type CampoInvalido } from '../../lib/http';
import type { Categoria } from '../catalogo/tipos';

/** Cuerpo de POST /api/inscripciones. No lleva precio ni monto: los calcula el servidor. */
export interface SolicitudInscripcion {
  dni: string;
  nombres: string;
  correo: string;
  categoria: Categoria;
  codigoUniversitario?: string;
  tallerId?: number;
}

export type ResultadoInscripcion =
  | { tipo: 'creada'; inscripcionId: number; monto: string; estado: string }
  | { tipo: 'datosInvalidos'; campos: CampoInvalido[] }
  | { tipo: 'cuentaExistente' }
  | { tipo: 'sinCupos' }
  | { tipo: 'tallerInactivo' }
  | { tipo: 'tallerInexistente' }
  | { tipo: 'sinConexion' }
  | { tipo: 'error' };

interface RespuestaCreada {
  inscripcionId: number;
  monto: string;
  estado: string;
}

export async function inscribir(s: SolicitudInscripcion): Promise<ResultadoInscripcion> {
  const cuerpo: SolicitudInscripcion = {
    dni: s.dni,
    nombres: s.nombres,
    correo: s.correo,
    categoria: s.categoria,
    ...(s.categoria === 'ESTUDIANTE' ? { codigoUniversitario: s.codigoUniversitario } : {}),
    ...(s.tallerId !== undefined ? { tallerId: s.tallerId } : {}),
  };
  const r = await solicitar<RespuestaCreada>('POST', '/api/inscripciones', cuerpo);
  if (r.ok) return { tipo: 'creada', ...r.datos };
  if (r.estado === 0) return { tipo: 'sinConexion' };
  switch (r.codigo) {
    case 'DATOS_INVALIDOS':
      return { tipo: 'datosInvalidos', campos: camposInvalidos(r.cuerpo) };
    case 'CUENTA_EXISTENTE':
      return { tipo: 'cuentaExistente' };
    case 'SIN_CUPOS':
      return { tipo: 'sinCupos' };
    case 'TALLER_INACTIVO':
      return { tipo: 'tallerInactivo' };
    case 'TALLER_INEXISTENTE':
      return { tipo: 'tallerInexistente' };
    default:
      return { tipo: 'error' };
  }
}
