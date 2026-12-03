import { GraduationCap, Users } from 'lucide-react';
import { formatearMonto } from '../../lib/formato';
import { CATEGORIAS, NOMBRE_CATEGORIA, type Categoria } from '../catalogo/tipos';

interface Props {
  categoria: Categoria;
  onCategoria: (c: Categoria) => void;
  codigo: string;
  onCodigo: (codigo: string) => void;
  pase: Record<Categoria, string>;
  errorCodigo?: string;
  deshabilitado?: boolean;
}

const ICONO = { ESTUDIANTE: GraduationCap, PUBLICO_GENERAL: Users } as const;

/** Categoría con su precio de pase; el código universitario solo aparece para Estudiante. */
export function SelectorCategoria({ categoria, onCategoria, codigo, onCodigo, pase, errorCodigo, deshabilitado }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <fieldset>
        <legend className="etiqueta">
          Tipo de participante <span className="text-error" aria-hidden="true">*</span>
        </legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CATEGORIAS.map((c) => {
            const Icono = ICONO[c];
            const activa = c === categoria;
            return (
              <label
                key={c}
                className={`flex cursor-pointer items-center gap-3 rounded border px-3 py-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ambar ${
                  activa
                    ? 'border-primary-container bg-primary-container text-on-primary'
                    : 'border-borde bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                <input
                  type="radio"
                  name="categoria"
                  value={c}
                  checked={activa}
                  onChange={() => onCategoria(c)}
                  disabled={deshabilitado}
                  className="sr-only"
                />
                <Icono className="size-5 shrink-0" aria-hidden="true" />
                <span className="flex flex-col">
                  <span className="text-sm font-semibold">{NOMBRE_CATEGORIA[c]}</span>
                  <span className={`num text-xs ${activa ? 'text-on-primary/80' : 'text-on-surface-variant'}`}>
                    Pase {formatearMonto(pase[c])}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {categoria === 'ESTUDIANTE' && (
        <div>
          <label htmlFor="codigoUniversitario" className="etiqueta">
            Código universitario <span className="text-error" aria-hidden="true">*</span>
          </label>
          <input
            id="codigoUniversitario"
            name="codigoUniversitario"
            type="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            value={codigo}
            onChange={(e) => onCodigo(e.target.value)}
            disabled={deshabilitado}
            aria-invalid={errorCodigo ? true : undefined}
            aria-describedby={errorCodigo ? 'codigo-error' : 'codigo-ayuda'}
            className="campo num"
          />
          {errorCodigo ? (
            <p id="codigo-error" className="mt-1 text-sm text-error">
              {errorCodigo}
            </p>
          ) : (
            <p id="codigo-ayuda" className="mt-1 text-xs text-on-surface-variant">
              Entre 4 y 20 letras o números.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
