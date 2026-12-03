import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const ENLACES = [
  { a: '/', texto: 'Conferencias', fin: true },
  { a: '/registro', texto: 'Registro', fin: false },
  { a: '/gestion', texto: 'Gestión', fin: false },
];

function Logo() {
  return (
    <span className="flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded bg-primary-container font-display text-[11px] font-extrabold tracking-tight text-white" aria-hidden="true">
        FIIS
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-base font-bold tracking-tight text-primary">FIIS 2026</span>
        <span className="mt-1 text-label uppercase text-on-surface-variant">UNAS · Tingo María</span>
      </span>
    </span>
  );
}

/** Encabezado, navegación y pie comunes (prototipo «conferencias_agenda_p_blica_fiis_2026»). */
export function Marco() {
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();
  const [rutaMenu, setRutaMenu] = useState(pathname);
  if (rutaMenu !== pathname) {
    setRutaMenu(pathname);
    setMenuAbierto(false);
  }

  const clase = ({ isActive }: { isActive: boolean }) =>
    `rounded px-4 py-1.5 text-sm transition-colors ${
      isActive ? 'bg-primary-container font-semibold text-on-primary shadow-sm' : 'font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-white focus:px-4 focus:py-2 focus:shadow-nivel3">
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-40 border-b border-borde/60 bg-surface/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 lg:px-10">
          <NavLink to="/" aria-label="FIIS 2026, inicio">
            <Logo />
          </NavLink>
          <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
            {ENLACES.map((e) => (
              <NavLink key={e.a} to={e.a} end={e.fin} className={clase}>
                {e.texto}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden rounded bg-surface-container-high px-2 py-0.5 text-label uppercase text-primary sm:inline-flex">
              VIII Ciclo FIIS 2026
            </span>
            <button
              type="button"
              className="rounded p-2 text-primary hover:bg-surface-container md:hidden"
              aria-expanded={menuAbierto}
              aria-controls="menu-movil"
              onClick={() => setMenuAbierto((v) => !v)}
            >
              {menuAbierto ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
              <span className="sr-only">Menú</span>
            </button>
          </div>
        </div>
        {menuAbierto && (
          <nav id="menu-movil" aria-label="Principal" className="flex flex-col gap-1 border-t border-borde px-4 py-3 md:hidden">
            {ENLACES.map((e) => (
              <NavLink key={e.a} to={e.a} end={e.fin} className={clase}>
                {e.texto}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main id="contenido" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 bg-surface-container-low">
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-10 text-sm md:grid-cols-3 lg:px-10">
          <div>
            <p className="font-display text-base font-bold text-primary">VIII Ciclo de Conferencias y Talleres FIIS 2026</p>
            <p className="mt-1 text-on-surface-variant">Facultad de Ingeniería en Informática y Sistemas</p>
            <p className="text-xs font-semibold text-on-surface-variant">Universidad Nacional Agraria de la Selva · UNAS</p>
          </div>
          <div className="md:text-center">
            <p className="font-semibold">Tingo María, Huánuco, Perú</p>
            <p className="text-on-surface-variant">Campus Universitario UNAS</p>
          </div>
          <div className="md:text-right">
            <p className="font-semibold">Tus datos personales</p>
            <p className="text-on-surface-variant">Tratados conforme a la Ley N.° 29733 solo para gestionar tu inscripción.</p>
          </div>
        </div>
        <p className="border-t border-borde py-5 text-center text-xs text-on-surface-variant">
          © 2026 Facultad de Ingeniería en Informática y Sistemas · UNAS
        </p>
      </footer>
    </div>
  );
}
