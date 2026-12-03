import { describe, expect, it } from 'vitest';
import { simularServidor } from '../test/fetchSimulado';
import { solicitar } from './http';

describe('cliente HTTP', () => {
  it('pide la cookie XSRF-TOKEN si falta y la reenvía en la cabecera X-XSRF-TOKEN', async () => {
    const { llamadas } = simularServidor((l) =>
      l.metodo === 'GET' ? { estado: 401, cuerpo: { codigo: 'NO_AUTENTICADO' }, cookie: 'XSRF-TOKEN=tok-123; path=/' } : { estado: 201, cuerpo: { id: 1 } },
    );
    const r = await solicitar('POST', '/api/admin/talleres', { titulo: 'x' }, { csrf: true });
    expect(r.ok).toBe(true);
    expect(llamadas.map((l) => `${l.metodo} ${l.url}`)).toEqual(['GET /api/admin/sesion', 'POST /api/admin/talleres']);
    expect(llamadas[1]!.cabeceras['X-XSRF-TOKEN']).toBe('tok-123');
  });

  it('no adjunta CSRF en las rutas públicas', async () => {
    document.cookie = 'XSRF-TOKEN=tok; path=/';
    const { llamadas } = simularServidor(() => ({ estado: 201, cuerpo: {} }));
    await solicitar('POST', '/api/inscripciones', {});
    expect(llamadas[0]!.cabeceras['X-XSRF-TOKEN']).toBeUndefined();
  });

  it('traduce el código de error y la falta de conexión sin lanzar', async () => {
    simularServidor(() => ({ estado: 409, cuerpo: { codigo: 'SIN_CUPOS' } }));
    expect(await solicitar('GET', '/x')).toMatchObject({ ok: false, estado: 409, codigo: 'SIN_CUPOS' });

    simularServidor(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await solicitar('GET', '/x')).toMatchObject({ ok: false, estado: 0, codigo: 'SIN_CONEXION' });
  });
});
