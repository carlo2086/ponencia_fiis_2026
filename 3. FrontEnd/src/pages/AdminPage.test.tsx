import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { simularServidor, type Llamada, type RespuestaSimulada } from '../test/fetchSimulado';
import { AdminPage } from './AdminPage';

const TALLER = {
  id: 4,
  titulo: 'PROGRAMACIÓN DE RED - SDN',
  instructores: 'Ing. Demo',
  fecha: '2026-12-02',
  cupos: 30,
  inscritos: 12,
  activo: true,
  version: 3,
  precioEstudiante: '30.00',
  precioPublico: '40.00',
};

function montar() {
  render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

/** Servidor con sesión: empieza sin sesión y la abre con la contraseña correcta. */
function servidorConSesion(extra?: (l: Llamada) => RespuestaSimulada | undefined) {
  let autenticado = false;
  return simularServidor((l) => {
    const r = extra?.(l);
    if (r) return r;
    if (l.url === '/api/admin/sesion' && l.metodo === 'GET')
      return autenticado ? { estado: 200, cuerpo: { usuario: 'organizador', rol: 'ORGANIZADOR' } } : { estado: 401, cuerpo: { codigo: 'NO_AUTENTICADO' }, cookie: 'XSRF-TOKEN=t1; path=/' };
    if (l.url === '/api/admin/sesion' && l.metodo === 'POST') {
      if ((l.cuerpo as { contrasena: string }).contrasena !== 'clave-correcta') return { estado: 401, cuerpo: { codigo: 'CREDENCIALES_INVALIDAS' } };
      autenticado = true;
      return { estado: 200, cuerpo: { usuario: 'organizador', rol: 'ORGANIZADOR' }, cookie: 'XSRF-TOKEN=t2; path=/' };
    }
    if (!autenticado) return { estado: 401, cuerpo: { codigo: 'NO_AUTENTICADO' } };
    if (l.url === '/api/admin/talleres') return { estado: 200, cuerpo: [TALLER] };
    if (l.url === '/api/admin/ponencias') return { estado: 200, cuerpo: [] };
    return { estado: 404, cuerpo: { codigo: 'NO_ENCONTRADO' } };
  });
}

describe('AdminPage', () => {
  it('sin sesión muestra el inicio de sesión; credenciales erróneas dan un mensaje uniforme', async () => {
    const { llamadas } = servidorConSesion();
    const usuario = montar();
    await usuario.type(await screen.findByLabelText('Usuario'), 'organizador');
    await usuario.type(screen.getByLabelText('Contraseña'), 'mala');
    await usuario.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(await screen.findByText(/usuario o contraseña incorrectos/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toHaveValue('');
    const post = llamadas.find((l) => l.metodo === 'POST')!;
    expect(post.cabeceras['X-XSRF-TOKEN']).toBe('t1');
  });

  it('tras iniciar sesión lista las actividades y usa el token CSRF rotado', async () => {
    const { llamadas } = servidorConSesion((l) =>
      l.metodo === 'PATCH' ? { estado: 200, cuerpo: { ...TALLER, activo: false, version: 4 } } : undefined,
    );
    const usuario = montar();
    await usuario.type(await screen.findByLabelText('Usuario'), 'organizador');
    await usuario.type(screen.getByLabelText('Contraseña'), 'clave-correcta');
    await usuario.click(screen.getByRole('button', { name: /iniciar sesión/i }));

    expect(await screen.findByRole('heading', { name: /gestión de ponencias y talleres/i })).toBeInTheDocument();
    const fila = (await screen.findByText('PROGRAMACIÓN DE RED - SDN')).closest('tr')!;
    await usuario.click(within(fila).getByRole('button', { name: /desactivar/i }));
    const dialogo = screen.getByRole('alertdialog');
    expect(dialogo).toHaveTextContent('12 inscritos');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Desactivar' }));

    expect(await screen.findByText(/desactivado: ya no aparece en el catálogo público\. Conserva 12 inscritos/i)).toBeInTheDocument();
    const patch = llamadas.find((l) => l.metodo === 'PATCH')!;
    expect(patch.cuerpo).toEqual({ activo: false, version: 3 });
    expect(patch.cabeceras['X-XSRF-TOKEN']).toBe('t2');
    expect(within(screen.getByText('PROGRAMACIÓN DE RED - SDN').closest('tr')!).getByText('Inactivo')).toBeInTheDocument();
  });

  it('si la sesión expira (401) vuelve al inicio de sesión con un aviso', async () => {
    let expirada = false;
    servidorConSesion((l) => (expirada && l.url.startsWith('/api/admin/talleres') ? { estado: 401, cuerpo: { codigo: 'NO_AUTENTICADO' } } : undefined));
    const usuario = montar();
    await usuario.type(await screen.findByLabelText('Usuario'), 'organizador');
    await usuario.type(screen.getByLabelText('Contraseña'), 'clave-correcta');
    await usuario.click(screen.getByRole('button', { name: /iniciar sesión/i }));
    await screen.findByText('PROGRAMACIÓN DE RED - SDN');

    expirada = true;
    await usuario.click(screen.getByRole('button', { name: /actualizar lista/i }));
    expect(await screen.findByText(/tu sesión expiró/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Usuario')).toBeInTheDocument();
  });
});
