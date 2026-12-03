import type { InputHTMLAttributes, ReactNode } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'id'> {
  id: string;
  etiqueta: string;
  valor: string;
  onCambio: (v: string) => void;
  error?: string;
  ayuda?: ReactNode;
  prefijo?: string;
}

/** Campo etiquetado con el error del servidor o del cliente justo debajo (RF-12). */
export function CampoAdmin({ id, etiqueta, valor, onCambio, error, ayuda, prefijo, className = '', ...resto }: Props) {
  const describe = [ayuda ? `${id}-ayuda` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="etiqueta">
        {etiqueta}
      </label>
      <div className="relative">
        {prefijo && (
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-on-surface-variant">
            {prefijo}
          </span>
        )}
        <input
          id={id}
          name={id}
          value={valor}
          onChange={(e) => onCambio(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describe}
          className={`campo ${prefijo ? 'pl-9' : ''}`}
          {...resto}
        />
      </div>
      {ayuda && (
        <p id={`${id}-ayuda`} className="mt-1 text-xs text-on-surface-variant">
          {ayuda}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
