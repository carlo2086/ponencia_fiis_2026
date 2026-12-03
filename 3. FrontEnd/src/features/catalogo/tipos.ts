/** Contrato de GET /api/catalogo (TRD §5.1, CatalogoDto del backend). */

export type Categoria = 'ESTUDIANTE' | 'PUBLICO_GENERAL';

export const CATEGORIAS: readonly Categoria[] = ['ESTUDIANTE', 'PUBLICO_GENERAL'];

export const NOMBRE_CATEGORIA: Record<Categoria, string> = {
  ESTUDIANTE: 'Estudiante',
  PUBLICO_GENERAL: 'Público general',
};

export interface PonenciaPublica {
  id: number;
  titulo: string;
  expositor: string;
  fecha: string;
}

export interface TallerPublico {
  id: number;
  titulo: string;
  instructores: string;
  fecha: string;
  cuposDisponibles: number;
  agotado: boolean;
  precios: Record<Categoria, string>;
}

export interface Catalogo {
  pase: Record<Categoria, string>;
  ponencias: PonenciaPublica[];
  talleres: TallerPublico[];
}
