/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Origen del backend cuando no se usa el proxy de Vite (p. ej. https://api.ejemplo.edu.pe). */
  readonly VITE_API_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
