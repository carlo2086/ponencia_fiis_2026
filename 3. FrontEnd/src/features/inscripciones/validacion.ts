import type { Categoria } from '../catalogo/tipos';
import { esDniValido } from './lecturaDni';

/**
 * Validación de formato en el cliente, solo para responder al instante.
 * Replica TRD §6.1; la validación que cuenta es la del servidor.
 */
export interface DatosFormulario {
  dni: string;
  nombres: string;
  correo: string;
  categoria: Categoria;
  codigoUniversitario: string;
  tallerId: number | null;
  aceptaAviso: boolean;
}

const CORREO = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export function validarInscripcion(d: DatosFormulario): Record<string, string> {
  const e: Record<string, string> = {};
  if (!esDniValido(d.dni)) e.dni = 'El DNI debe tener exactamente 8 dígitos.';
  const nombres = d.nombres.trim();
  if (nombres.length === 0) e.nombres = 'Escribe tus nombres y apellidos.';
  else if (nombres.length > 100) e.nombres = 'Máximo 100 caracteres.';
  const correo = d.correo.trim();
  if (correo.length === 0) e.correo = 'Escribe tu correo electrónico.';
  else if (correo.length > 254 || !CORREO.test(correo)) e.correo = 'El correo no tiene un formato válido.';
  if (d.categoria === 'ESTUDIANTE') {
    const codigo = d.codigoUniversitario.trim();
    if (codigo.length === 0) e.codigoUniversitario = 'El código universitario es obligatorio para estudiantes.';
    else if (!/^[A-Za-z0-9]{4,20}$/.test(codigo)) e.codigoUniversitario = 'Entre 4 y 20 letras o números, sin espacios.';
  }
  if (!d.aceptaAviso) e.aceptaAviso = 'Debes aceptar el aviso de tratamiento de datos para continuar.';
  return e;
}
