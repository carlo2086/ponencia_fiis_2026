import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Enfoca un elemento después del siguiente render. Hace falta tras una respuesta del
 * servidor: en ese momento los campos aún están deshabilitados por el estado «enviando»
 * y un `focus()` inmediato no tendría efecto.
 */
export function useEnfocarTrasRender() {
  const pendiente = useRef<(() => HTMLElement | null) | null>(null);
  const [marca, setMarca] = useState(0);

  useEffect(() => {
    const buscar = pendiente.current;
    pendiente.current = null;
    buscar?.()?.focus();
  }, [marca]);

  return useCallback((buscar: string | (() => HTMLElement | null)) => {
    pendiente.current = typeof buscar === 'string' ? () => document.getElementById(buscar) : buscar;
    setMarca((m) => m + 1);
  }, []);
}
