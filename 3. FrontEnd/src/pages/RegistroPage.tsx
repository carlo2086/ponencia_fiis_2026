import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CircleAlert, Clock, GraduationCap, Info, Loader2, RefreshCw, ScanBarcode, UserPlus } from 'lucide-react';
import { useCatalogo } from '../features/catalogo/api';
import { NOMBRE_CATEGORIA, type Catalogo } from '../features/catalogo/tipos';
import { FormularioInscripcion, type InscripcionCreada } from '../features/inscripciones/FormularioInscripcion';
import { formatearMonto } from '../lib/formato';

/** Compone catálogo y formulario; el monto y el estado se muestran solo tras el 201 (RF-06). */
export function RegistroPage() {
  const { estado, recargar } = useCatalogo();
  const [params] = useSearchParams();
  const tallerInicial = Number(params.get('taller')) || null;
  const [creada, setCreada] = useState<InscripcionCreada | null>(null);
  const [intento, setIntento] = useState(0);

  function alCrear(r: InscripcionCreada) {
    setCreada(r);
    void recargar(); // el catálogo refleja el cupo recién ocupado
  }

  function nuevaInscripcion() {
    setCreada(null);
    setIntento((n) => n + 1); // formulario limpio
  }

  return (
    <>
      <div className="bg-surface-container-low">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 lg:px-10">
          <nav aria-label="Ruta de navegación" className="flex items-center gap-1.5 text-xs font-medium text-on-surface-variant">
            <Link to="/" className="hover:text-primary">
              Portal FIIS 2026
            </Link>
            <span aria-hidden="true">/</span>
            <span className="flex items-center gap-1 font-semibold text-primary" aria-current="page">
              <UserPlus className="size-3.5" aria-hidden="true" /> Registro de participante
            </span>
          </nav>
          <span className="flex items-center gap-1.5 rounded bg-white px-2 py-1 text-label uppercase text-on-surface-variant shadow-sm">
            <ScanBarcode className="size-3.5 text-primary-container" aria-hidden="true" /> Admite lector de código de barras
          </span>
        </div>
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-10 lg:py-10">
        {estado.tipo === 'cargando' && (
          <p role="status" className="flex items-center justify-center gap-2 py-24 text-on-surface-variant">
            <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Cargando talleres y precios…
          </p>
        )}
        {estado.tipo === 'error' && (
          <div role="alert" className="tarjeta mx-auto flex max-w-lg flex-col items-center gap-4 p-8 text-center">
            <CircleAlert className="size-8 text-error" aria-hidden="true" />
            <p>No se pudo cargar el catálogo. Sin él no podemos mostrarte talleres ni precios.</p>
            <button type="button" onClick={() => void recargar()} className="btn btn-secundario">
              <RefreshCw className="size-4" aria-hidden="true" /> Reintentar
            </button>
          </div>
        )}
        {estado.tipo === 'listo' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <aside className="order-2 flex flex-col gap-4 lg:order-1 lg:col-span-5">
              <ResumenPrecios catalogo={estado.catalogo} />
              <ComoFunciona />
            </aside>
            <section className="tarjeta order-1 p-5 shadow-nivel2 sm:p-8 lg:order-2 lg:col-span-7" aria-labelledby="titulo-registro">
              {creada ? (
                <Confirmacion creada={creada} onOtra={nuevaInscripcion} />
              ) : (
                <>
                  <div className="mb-6">
                    <h1 id="titulo-registro" className="text-headline font-bold tracking-tight text-primary">
                      Registro de participante
                    </h1>
                    <p className="mt-1 text-sm text-on-surface-variant">
                      Completa tus datos y pulsa «Confirmar inscripción». Los campos con <span className="text-error">*</span> son obligatorios.
                    </p>
                  </div>
                  <FormularioInscripcion
                    key={intento}
                    catalogo={estado.catalogo}
                    tallerInicial={tallerInicial}
                    onCreada={alCrear}
                    onRecargarCatalogo={() => void recargar()}
                  />
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </>
  );
}

function Confirmacion({ creada, onOtra }: { creada: InscripcionCreada; onOtra: () => void }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => titulo.current?.focus(), []);
  const pendiente = creada.estado === 'PENDIENTE_DE_PAGO';

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-lg border border-exito-borde bg-exito-fondo/60 p-5 sm:flex-row sm:items-center">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-tertiary-container text-white">
          <BadgeCheck className="size-7" aria-hidden="true" />
        </div>
        <div>
          <p className="text-label uppercase text-exito-texto">Inscripción confirmada</p>
          <h1 id="titulo-registro" ref={titulo} tabIndex={-1} className="text-2xl font-bold text-primary outline-none">
            ¡Tu inscripción fue registrada!
          </h1>
          <p className="text-sm text-on-surface-variant">Guarda tu número de inscripción.</p>
        </div>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Dato etiqueta="N.° de inscripción" valor={<span className="num">FIIS-2026-{String(creada.inscripcionId).padStart(5, '0')}</span>} />
        <Dato
          etiqueta="Estado"
          valor={
            <span className={`chip ${pendiente ? 'border-aviso-borde bg-aviso-fondo text-aviso-texto' : 'border-exito-borde bg-exito-fondo text-exito-texto'}`}>
              <Clock className="size-3" aria-hidden="true" /> {pendiente ? 'Pendiente de pago' : creada.estado}
            </span>
          }
        />
        <Dato etiqueta="Monto calculado por el sistema" valor={<span className="num text-2xl font-bold text-primary">{formatearMonto(creada.monto)}</span>} />
        <Dato etiqueta="Categoría" valor={NOMBRE_CATEGORIA[creada.categoria]} />
        <Dato etiqueta="Incluye" valor={creada.tallerTitulo ? `Pase a las ponencias + taller «${creada.tallerTitulo}»` : 'Pase a las ponencias (sin taller)'} ancho />
      </dl>

      <p className="flex items-start gap-2 rounded bg-surface-container-low px-4 py-3 text-sm text-on-surface-variant">
        <Info className="mt-0.5 size-4 shrink-0 text-primary-container" aria-hidden="true" />
        Tu inscripción queda pendiente de pago. La organización del ciclo te indicará cómo completarlo. El día del evento presenta tu DNI físico al ingresar.
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={onOtra} className="btn btn-secundario">
          <UserPlus className="size-4" aria-hidden="true" /> Registrar otra inscripción
        </button>
        <Link to="/" className="btn btn-primario">
          <ArrowLeft className="size-4" aria-hidden="true" /> Volver a conferencias
        </Link>
      </div>
    </div>
  );
}

function Dato({ etiqueta, valor, ancho }: { etiqueta: string; valor: ReactNode; ancho?: boolean }) {
  return (
    <div className={`rounded bg-surface-container-low px-4 py-3 ${ancho ? 'sm:col-span-2' : ''}`}>
      <dt className="text-label uppercase text-on-surface-variant">{etiqueta}</dt>
      <dd className="mt-1 font-semibold">{valor}</dd>
    </div>
  );
}

function ResumenPrecios({ catalogo }: { catalogo: Catalogo }) {
  const disponibles = catalogo.talleres.filter((t) => !t.agotado).length;
  return (
    <div className="tarjeta overflow-hidden">
      <div className="flex items-start justify-between gap-3 bg-primary-container p-5 text-on-primary">
        <div>
          <p className="text-label uppercase text-on-primary-container">VIII Ciclo FIIS 2026</p>
          <p className="mt-1 font-display text-lg font-semibold">Pase de dos días + taller opcional</p>
        </div>
        <span className="rounded bg-secondary-container px-2 py-0.5 text-label uppercase text-on-secondary-container">Inscripciones abiertas</span>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <div className="grid grid-cols-2 gap-3">
          {(['ESTUDIANTE', 'PUBLICO_GENERAL'] as const).map((c) => (
            <div key={c} className="rounded bg-surface-container p-3">
              <p className="flex items-center gap-1 text-label uppercase text-on-surface-variant">
                {c === 'ESTUDIANTE' && <GraduationCap className="size-3.5" aria-hidden="true" />} Pase · {NOMBRE_CATEGORIA[c]}
              </p>
              <p className="num mt-1 font-display text-xl font-bold text-primary">{formatearMonto(catalogo.pase[c])}</p>
            </div>
          ))}
        </div>
        <div className="rounded bg-surface-container-low p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-on-surface-variant">Talleres con cupos</span>
            <span className="num font-bold text-primary">
              {disponibles} de {catalogo.talleres.length}
            </span>
          </div>
          <p className="mt-2 text-xs text-on-surface-variant">
            Cada taller suma su precio al pase. Los agotados aparecen deshabilitados; los cupos se confirman al enviar.
          </p>
        </div>
      </div>
    </div>
  );
}

function ComoFunciona() {
  return (
    <div className="tarjeta flex flex-col gap-3 p-5 text-sm">
      <p className="flex items-center gap-2 font-semibold text-primary">
        <ScanBarcode className="size-4" aria-hidden="true" /> ¿Tienes lector de código de barras?
      </p>
      <p className="text-on-surface-variant">
        Pulsa «Escanear DNI» y acerca la etiqueta: el número se completa solo, pero la inscripción no se envía hasta que
        pulses «Confirmar inscripción». Si la lectura falla, puedes escribir el DNI.
      </p>
    </div>
  );
}
