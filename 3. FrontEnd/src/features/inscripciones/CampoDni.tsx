import { useRef, useState, type KeyboardEvent } from 'react';
import { CheckCircle2, IdCard, Keyboard, ScanBarcode, TriangleAlert } from 'lucide-react';
import { interpretarLectura } from './lecturaDni';

type Modo = 'manual' | 'escaner';
type Aviso = { tipo: 'reconocido'; dni: string } | { tipo: 'invalido' } | null;

interface Props {
  valor: string;
  onCambio: (dni: string) => void;
  error?: string;
  deshabilitado?: boolean;
}

/**
 * RF-05. El lector de código de barras emula un teclado y termina con Enter.
 * - El botón «Escanear DNI» enfoca un campo de captura no controlado: la lectura cruda
 *   nunca pasa al estado de React y se borra en cuanto se procesa.
 * - Enter se intercepta en ambos modos: ninguna lectura envía el formulario.
 * - El DNI es texto (inputMode="numeric", no type="number"): conserva los ceros iniciales.
 */
export function CampoDni({ valor, onCambio, error, deshabilitado }: Props) {
  const [modo, setModo] = useState<Modo>('manual');
  const [aviso, setAviso] = useState<Aviso>(null);
  const captura = useRef<HTMLInputElement>(null);
  const manual = useRef<HTMLInputElement>(null);

  function activarEscaner() {
    setModo('escaner');
    setAviso(null);
    // El campo de captura se monta en este mismo render.
    requestAnimationFrame(() => captura.current?.focus());
  }

  function activarManual() {
    setModo('manual');
    requestAnimationFrame(() => manual.current?.focus());
  }

  function alCapturar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const entrada = e.currentTarget;
    const lectura = interpretarLectura(entrada.value);
    entrada.value = ''; // se descarta la lectura cruda
    if (lectura.valida) {
      onCambio(lectura.dni);
      setAviso({ tipo: 'reconocido', dni: lectura.dni });
    } else {
      onCambio('');
      setAviso({ tipo: 'invalido' });
    }
  }

  function alEscribir(texto: string) {
    setAviso(null);
    onCambio(texto.replace(/\D/g, '').slice(0, 8));
  }

  const idError = 'dni-error';
  const idAyuda = 'dni-ayuda';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium" id="dni-titulo">
          Documento Nacional de Identidad (DNI) <span className="text-error" aria-hidden="true">*</span>
        </span>
        <div className="inline-flex rounded-lg bg-surface-container p-1" role="group" aria-labelledby="dni-titulo">
          <button
            type="button"
            onClick={activarEscaner}
            aria-pressed={modo === 'escaner'}
            disabled={deshabilitado}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              modo === 'escaner' ? 'bg-primary-container text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <ScanBarcode className="size-4" aria-hidden="true" /> Escanear DNI
          </button>
          <button
            type="button"
            onClick={activarManual}
            aria-pressed={modo === 'manual'}
            disabled={deshabilitado}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              modo === 'manual' ? 'bg-primary-container text-on-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Keyboard className="size-4" aria-hidden="true" /> Ingreso manual
          </button>
        </div>
      </div>

      {modo === 'escaner' && (
        <div className="relative overflow-hidden rounded-lg bg-surface-container-low p-4">
          <div className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-primary-fixed/60 blur-2xl" />
          <div className="relative flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-container text-on-primary shadow-md">
              <ScanBarcode className="size-6 motion-safe:animate-pulse" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="font-display text-sm font-bold text-primary">Esperando lectura del código de barras…</p>
              <p className="text-xs text-on-surface-variant">
                Acerca la etiqueta al lector. La lectura completa el DNI pero <strong>no envía</strong> el formulario.
              </p>
              <label htmlFor="dni-captura" className="sr-only">
                Captura del lector de código de barras
              </label>
              <input
                id="dni-captura"
                ref={captura}
                type="text"
                autoComplete="off"
                spellCheck={false}
                onKeyDown={alCapturar}
                disabled={deshabilitado}
                placeholder="Coloca el cursor aquí y escanea"
                className="campo num bg-white text-sm"
              />
            </div>
          </div>
        </div>
      )}

      <div>
        <label htmlFor="dni" className="sr-only">
          Número de DNI
        </label>
        <div className="relative">
          <IdCard className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-on-surface-variant" aria-hidden="true" />
          <input
            id="dni"
            ref={manual}
            name="dni"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={8}
            pattern="[0-9]{8}"
            value={valor}
            onChange={(e) => alEscribir(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            disabled={deshabilitado}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${idAyuda}${error ? ` ${idError}` : ''}`}
            placeholder="8 dígitos"
            className="campo num pl-11 text-lg font-semibold tracking-[0.2em]"
          />
        </div>
        <p id={idAyuda} className="mt-1 text-xs text-on-surface-variant">
          Ocho dígitos, incluidos los ceros iniciales.
        </p>
      </div>

      <div role="status" aria-live="polite" className="empty:hidden">
        {aviso?.tipo === 'reconocido' && (
          <p className="flex items-start gap-2 rounded border border-exito-borde bg-exito-fondo px-3 py-2 text-sm text-exito-texto">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              DNI <strong className="num">{aviso.dni}</strong> reconocido. Revisa que coincida con tu documento antes de confirmar.
            </span>
          </p>
        )}
        {aviso?.tipo === 'invalido' && (
          <p className="flex items-start gap-2 rounded border border-aviso-borde bg-aviso-fondo px-3 py-2 text-sm text-aviso-texto">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>No se reconoció la lectura. Vuelve a escanear o escribe el DNI con «Ingreso manual».</span>
          </p>
        )}
      </div>

      {error && (
        <p id={idError} className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
