/**
 * Formato de montos y fechas. Los montos viajan como cadena decimal ("50.00"):
 * se operan en céntimos enteros para no introducir errores de coma flotante.
 */

export function aCentimos(monto: string): number {
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(monto.trim());
  if (!m) return Number.NaN;
  const [, enteros = '0', decimales = ''] = m;
  return Number(enteros) * 100 + Number(decimales.padEnd(2, '0'));
}

export function deCentimos(centimos: number): string {
  const entero = Math.trunc(centimos / 100);
  const resto = String(Math.abs(centimos % 100)).padStart(2, '0');
  return `${entero}.${resto}`;
}

export function sumarMontos(...montos: string[]): string {
  return deCentimos(montos.reduce((t, m) => t + aCentimos(m), 0));
}

/** "50.00" → "S/ 50,00" (convención peruana del documento). */
export function formatearMonto(monto: string): string {
  const centimos = aCentimos(monto);
  if (Number.isNaN(centimos)) return `S/ ${monto}`;
  const [entero = '0', decimales = '00'] = deCentimos(centimos).split('.');
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `S/ ${conMiles},${decimales}`;
}

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

/** Interpreta "AAAA-MM-DD" como fecha de calendario (sin zona horaria). */
function partes(iso: string): { anio: number; mes: number; dia: number; semana: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const anio = Number(m[1]);
  const mes = Number(m[2]) - 1;
  const dia = Number(m[3]);
  const semana = new Date(Date.UTC(anio, mes, dia)).getUTCDay();
  return { anio, mes, dia, semana };
}

/** "2026-12-03" → "Jueves 3 Dic" */
export function fechaCorta(iso: string): string {
  const p = partes(iso);
  return p ? `${DIAS[p.semana]} ${p.dia} ${MESES_CORTOS[p.mes]}` : iso;
}

/** "2026-12-03" → "Jue 03" */
export function fechaMinima(iso: string): string {
  const p = partes(iso);
  return p ? `${DIAS[p.semana]!.slice(0, 3)} ${String(p.dia).padStart(2, '0')}` : iso;
}

/** ("2026-12-01", "2026-12-02") → "Mar 01 – Mié 02 Dic"; meses distintos: "Lun 30 Nov – Mar 01 Dic". */
export function rangoFechas(inicio: string, fin: string): string {
  const a = partes(inicio);
  const b = partes(fin);
  if (!a || !b) return `${inicio} – ${fin}`;
  if (inicio === fin) return fechaCorta(inicio);
  const finTexto = `${fechaMinima(fin)} ${MESES_CORTOS[b.mes]}`;
  return a.mes === b.mes && a.anio === b.anio ? `${fechaMinima(inicio)} – ${finTexto}` : `${fechaMinima(inicio)} ${MESES_CORTOS[a.mes]} – ${finTexto}`;
}

/** "2026-12-03" → "jueves 3 de diciembre de 2026" */
export function fechaLarga(iso: string): string {
  const p = partes(iso);
  return p ? `${DIAS[p.semana]!.toLowerCase()} ${p.dia} de ${MESES[p.mes]} de ${p.anio}` : iso;
}

/** "2026-12-03" → { dia: "03", mes: "DIC" } para bloques de calendario. */
export function bloqueFecha(iso: string): { dia: string; mes: string } {
  const p = partes(iso);
  return p ? { dia: String(p.dia).padStart(2, '0'), mes: MESES_CORTOS[p.mes]!.toUpperCase() } : { dia: '--', mes: '---' };
}

/** Quita tildes y pasa a minúsculas para búsquedas tolerantes. */
export function normalizarBusqueda(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}
