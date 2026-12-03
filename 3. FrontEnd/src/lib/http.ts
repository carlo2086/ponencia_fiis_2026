/**
 * Único punto de salida HTTP de la aplicación: los componentes no llaman a fetch directamente.
 * Devuelve siempre un resultado (nunca lanza) para que cada feature lo traduzca a su propio tipo.
 */

export type CuerpoError = { codigo?: string; [clave: string]: unknown };

export type Respuesta<T> =
  | { ok: true; estado: number; datos: T }
  | { ok: false; estado: number; codigo: string; cuerpo: CuerpoError };

/** Prefijo de la API. Vacío en desarrollo: Vite reenvía /api al backend (mismo origen). */
const BASE: string = import.meta.env.VITE_API_BASE ?? '';

const COOKIE_CSRF = 'XSRF-TOKEN';
const CABECERA_CSRF = 'X-XSRF-TOKEN';
const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function leerCookie(nombre: string): string | null {
  const par = document.cookie.split('; ').find((c) => c.startsWith(`${nombre}=`));
  return par ? decodeURIComponent(par.slice(nombre.length + 1)) : null;
}

/** La API emite la cookie XSRF-TOKEN en cualquier respuesta; si aún no la tenemos, se pide una. */
async function tokenCsrf(): Promise<string | null> {
  let token = leerCookie(COOKIE_CSRF);
  if (!token) {
    try {
      await fetch(`${BASE}/api/admin/sesion`, { credentials: 'include' });
    } catch {
      /* sin red: la solicitud principal informará el error */
    }
    token = leerCookie(COOKIE_CSRF);
  }
  return token;
}

export interface Opciones {
  /** Adjunta el token CSRF (obligatorio en escrituras de /api/admin/**). */
  csrf?: boolean;
}

export async function solicitar<T>(
  metodo: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  ruta: string,
  cuerpo?: unknown,
  opciones: Opciones = {},
): Promise<Respuesta<T>> {
  const cabeceras: Record<string, string> = { Accept: 'application/json' };
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
  if (opciones.csrf && !METODOS_SEGUROS.has(metodo)) {
    const token = await tokenCsrf();
    if (token) cabeceras[CABECERA_CSRF] = token;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      credentials: 'include',
    });
  } catch {
    return { ok: false, estado: 0, codigo: 'SIN_CONEXION', cuerpo: {} };
  }

  const json = await leerJson(res);
  if (res.ok) return { ok: true, estado: res.status, datos: json as T };
  const cuerpoError = (json && typeof json === 'object' ? json : {}) as CuerpoError;
  return {
    ok: false,
    estado: res.status,
    codigo: typeof cuerpoError.codigo === 'string' ? cuerpoError.codigo : `HTTP_${res.status}`,
    cuerpo: cuerpoError,
  };
}

async function leerJson(res: Response): Promise<unknown> {
  if (res.status === 204) return null;
  const texto = await res.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return null;
  }
}

export interface CampoInvalido {
  campo: string;
  motivo: string;
}

/** Extrae `campos` de un 400 DATOS_INVALIDOS (lista vacía si el cuerpo era ilegible). */
export function camposInvalidos(cuerpo: CuerpoError): CampoInvalido[] {
  const campos = cuerpo.campos;
  if (!Array.isArray(campos)) return [];
  return campos.filter(
    (c): c is CampoInvalido =>
      !!c && typeof c === 'object' && typeof (c as CampoInvalido).campo === 'string',
  );
}

/** Convierte la lista de campos inválidos en un mapa campo → motivo. */
export function erroresPorCampo(campos: CampoInvalido[]): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const c of campos) mapa[c.campo] ??= c.motivo;
  return mapa;
}
