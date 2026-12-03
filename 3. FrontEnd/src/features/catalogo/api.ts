import { useCallback, useEffect, useState } from 'react';
import { solicitar } from '../../lib/http';
import type { Catalogo } from './tipos';

export type EstadoCatalogo =
  | { tipo: 'cargando' }
  | { tipo: 'error'; sinConexion: boolean }
  | { tipo: 'listo'; catalogo: Catalogo };

export async function obtenerCatalogo(): Promise<EstadoCatalogo> {
  const r = await solicitar<Catalogo>('GET', '/api/catalogo');
  if (r.ok) return { tipo: 'listo', catalogo: r.datos };
  return { tipo: 'error', sinConexion: r.estado === 0 };
}

/**
 * Carga el catálogo público y permite recargarlo (p. ej. tras un 409 SIN_CUPOS).
 * Durante una recarga conserva el último catálogo para no vaciar la pantalla.
 */
export function useCatalogo() {
  const [estado, setEstado] = useState<EstadoCatalogo>({ tipo: 'cargando' });

  const recargar = useCallback(async () => {
    const nuevo = await obtenerCatalogo();
    setEstado(nuevo);
    return nuevo;
  }, []);

  useEffect(() => {
    let vigente = true;
    obtenerCatalogo().then((nuevo) => {
      if (vigente) setEstado(nuevo);
    });
    return () => {
      vigente = false;
    };
  }, []);

  return { estado, recargar };
}
