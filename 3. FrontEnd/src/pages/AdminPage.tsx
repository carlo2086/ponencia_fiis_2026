import { useCallback, useEffect, useState } from 'react';
import { LayoutDashboard, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { cerrarSesion, consultarSesion, type Sesion } from '../features/admin/api';
import { InicioSesion } from '../features/admin/InicioSesion';
import { PanelGestion } from '../features/admin/PanelGestion';

type Estado = { tipo: 'verificando' } | { tipo: 'anonimo'; aviso: string | null } | { tipo: 'autenticado'; sesion: Sesion };

/**
 * Panel del organizador. Ocultar la pantalla no protege nada: cada endpoint de
 * /api/admin/** exige sesión y rol ORGANIZADOR en el servidor (401/403).
 */
export function AdminPage() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'verificando' });

  useEffect(() => {
    let vigente = true;
    consultarSesion().then((r) => {
      if (!vigente) return;
      setEstado(r.tipo === 'ok' ? { tipo: 'autenticado', sesion: r.datos } : { tipo: 'anonimo', aviso: null });
    });
    return () => {
      vigente = false;
    };
  }, []);

  const sesionExpirada = useCallback(() => {
    setEstado({ tipo: 'anonimo', aviso: 'Tu sesión expiró o se cerró. Vuelve a iniciar sesión para continuar.' });
  }, []);

  async function salir() {
    await cerrarSesion();
    setEstado({ tipo: 'anonimo', aviso: 'Cerraste sesión.' });
  }

  if (estado.tipo === 'verificando') {
    return (
      <p role="status" className="flex items-center justify-center gap-2 py-24 text-on-surface-variant">
        <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Verificando sesión…
      </p>
    );
  }

  if (estado.tipo === 'anonimo') {
    return <InicioSesion aviso={estado.aviso} onIniciada={(sesion) => setEstado({ tipo: 'autenticado', sesion })} />;
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-10 lg:py-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-lg bg-primary-container text-on-primary">
            <LayoutDashboard className="size-6" aria-hidden="true" />
          </div>
          <div>
            <p className="flex flex-wrap items-center gap-2 text-label uppercase">
              <span className="rounded bg-surface-container-high px-1.5 py-0.5 text-primary">Área privada del comité organizador</span>
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-primary sm:text-3xl">Gestión de ponencias y talleres</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 rounded-lg border border-borde bg-white px-3 py-1.5 text-sm">
            <ShieldCheck className="size-4 text-primary-container" aria-hidden="true" />
            <span>
              <span className="font-semibold">{estado.sesion.usuario}</span>
              <span className="block text-label uppercase text-on-surface-variant">{estado.sesion.rol}</span>
            </span>
          </span>
          <button type="button" onClick={() => void salir()} className="btn btn-secundario">
            <LogOut className="size-4" aria-hidden="true" /> Cerrar sesión
          </button>
        </div>
      </div>
      <PanelGestion onSesionExpirada={sesionExpirada} />
    </div>
  );
}
