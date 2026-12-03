/**
 * Interpretación de la lectura del lector de código de barras (emulación de teclado).
 *
 * Formato ensayado para la demostración: la etiqueta codifica el DNI como 8 dígitos
 * (los ceros iniciales forman parte del número). Algunos lectores añaden espacios o
 * un retorno de carro al final; se ignoran. Cualquier otra lectura se rechaza.
 * Si el formato de las etiquetas reales cambia, este es el único lugar que se ajusta.
 */
export type Lectura = { valida: true; dni: string } | { valida: false };

export function interpretarLectura(cruda: string): Lectura {
  const limpia = cruda.replace(/[\r\n\t ]+/g, '');
  return /^[0-9]{8}$/.test(limpia) ? { valida: true, dni: limpia } : { valida: false };
}

/** Regla del servidor (TRD §6.1): exactamente 8 dígitos ASCII, como texto. */
export function esDniValido(dni: string): boolean {
  return /^[0-9]{8}$/.test(dni);
}
