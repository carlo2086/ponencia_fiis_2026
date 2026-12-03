import { aCentimos, deCentimos } from '../../lib/formato';

/** Réplica de TRD §6.2 solo para respuesta inmediata; el servidor vuelve a validar todo. */

export const CUPOS_MAXIMO = 1000;
const MONTO = /^\d{1,4}(\.\d{1,2})?$/;

export function validarTexto(valor: string, maximo: number, nombre: string): string | null {
  const t = valor.trim();
  if (t.length === 0) return `${nombre} es obligatorio.`;
  if (t.length > maximo) return `Máximo ${maximo} caracteres.`;
  return null;
}

export function validarFecha(valor: string): string | null {
  if (!valor) return 'La fecha es obligatoria.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || Number.isNaN(Date.parse(`${valor}T00:00:00Z`))) return 'Fecha no válida.';
  return null;
}

export function validarCupos(valor: string): string | null {
  if (!/^\d+$/.test(valor.trim())) return `Debe ser un número entero entre 1 y ${CUPOS_MAXIMO}.`;
  const n = Number(valor);
  if (n < 1 || n > CUPOS_MAXIMO) return `Debe ser un número entero entre 1 y ${CUPOS_MAXIMO}.`;
  return null;
}

export function validarPrecio(valor: string): string | null {
  const t = valor.trim().replace(',', '.');
  if (!MONTO.test(t)) return 'Monto ≥ 0 con hasta dos decimales (p. ej. 30.00).';
  return null;
}

/** "30" → "30.00", "30,5" → "30.50". Si no es un monto, se envía tal cual y el servidor responde 400. */
export function normalizarPrecio(valor: string): string {
  const t = valor.trim().replace(',', '.');
  return MONTO.test(t) ? deCentimos(aCentimos(t)) : t;
}
