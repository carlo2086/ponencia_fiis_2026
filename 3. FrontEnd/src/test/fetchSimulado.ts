import { vi } from 'vitest';

export interface Llamada {
  metodo: string;
  url: string;
  cuerpo: unknown;
  cabeceras: Record<string, string>;
}

export interface RespuestaSimulada {
  estado: number;
  cuerpo?: unknown;
  /** Simula la cookie que emitiría el servidor (p. ej. XSRF-TOKEN). */
  cookie?: string;
}

type Manejador = (l: Llamada) => RespuestaSimulada | Promise<RespuestaSimulada>;

/** Sustituye fetch por un servidor simulado y registra cada llamada. */
export function simularServidor(manejador: Manejador) {
  const llamadas: Llamada[] = [];
  const fetchFalso = vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
    const llamada: Llamada = {
      metodo: init?.method ?? 'GET',
      url: String(entrada),
      cuerpo: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
      cabeceras: (init?.headers as Record<string, string>) ?? {},
    };
    llamadas.push(llamada);
    const r = await manejador(llamada);
    if (r.cookie) document.cookie = r.cookie;
    const texto = r.cuerpo === undefined ? '' : JSON.stringify(r.cuerpo);
    return new Response(r.estado === 204 ? null : texto, { status: r.estado, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchFalso);
  return { llamadas, fetchFalso };
}

/** Promesa controlable desde la prueba: permite observar el estado «enviando». */
export function diferida<T>() {
  let resolver!: (v: T) => void;
  const promesa = new Promise<T>((r) => (resolver = r));
  return { promesa, resolver };
}
