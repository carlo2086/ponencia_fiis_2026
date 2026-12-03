import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { simularServidor } from '../../test/fetchSimulado';
import type { PonenciaAdmin, TallerAdmin } from './api';
import { ConfirmarCambioEstado } from './ConfirmarCambioEstado';
import { FormularioTaller } from './FormularioTaller';
import { ListaActividades, type FiltroEstado, type Pestana } from './ListaActividades';

const TALLER: TallerAdmin = {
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
const INACTIVO: TallerAdmin = { ...TALLER, id: 5, titulo: 'Taller retirado', activo: false, inscritos: 2, version: 1 };
const PONENCIA: PonenciaAdmin = { id: 1, titulo: 'Charla inaugural', expositor: 'Dra. Demo', fecha: '2026-12-01', activo: true, version: 0 };

function lista(pestana: Pestana = 'talleres', filtro: FiltroEstado = 'todas') {
  const props = {
    pestana,
    onPestana: vi.fn(),
    filtro,
    onFiltro: vi.fn(),
    talleres: [TALLER, INACTIVO],
    ponencias: [PONENCIA],
    onNuevo: vi.fn(),
    onEditarTaller: vi.fn(),
    onEditarPonencia: vi.fn(),
    onEstadoTaller: vi.fn(),
    onEstadoPonencia: vi.fn(),
  };
  render(<ListaActividades {...props} />);
  return props;
}

describe('ListaActividades (RF-10)', () => {
  it('muestra activos e inactivos con estado, inscritos/cupos y versión', () => {
    lista();
    const filas = screen.getAllByRole('row').slice(1);
    expect(filas).toHaveLength(2);
    expect(within(filas[0]!).getByText('12 / 30')).toBeInTheDocument();
    expect(within(filas[0]!).getByText('Activo')).toBeInTheDocument();
    expect(within(filas[0]!).getByText('v3')).toBeInTheDocument();
    expect(within(filas[1]!).getByText('Inactivo')).toBeInTheDocument();
    expect(within(filas[1]!).getByRole('button', { name: /reactivar/i })).toBeInTheDocument();
  });

  it('filtra por estado y cambia de pestaña', async () => {
    const usuario = userEvent.setup();
    const props = lista('talleres', 'inactivas');
    expect(screen.getAllByRole('row')).toHaveLength(2);
    expect(screen.getByText('Taller retirado')).toBeInTheDocument();

    await usuario.click(screen.getByRole('radio', { name: 'Activas' }));
    expect(props.onFiltro).toHaveBeenCalledWith('activas');
    await usuario.click(screen.getByRole('tab', { name: /ponencias/i }));
    expect(props.onPestana).toHaveBeenCalledWith('ponencias');
  });
});

describe('ConfirmarCambioEstado (RF-09, RF-12)', () => {
  it('al desactivar un taller con inscritos lo advierte', async () => {
    const onConfirmar = vi.fn();
    render(
      <ConfirmarCambioEstado tipo="taller" titulo={TALLER.titulo} activar={false} inscritos={12} pendiente={false} error={null} onConfirmar={onConfirmar} onCancelar={vi.fn()} />,
    );
    const dialogo = screen.getByRole('alertdialog', { name: /desactivar el taller/i });
    expect(dialogo).toHaveTextContent('Este taller tiene 12 inscritos; se conservarán, pero no se aceptarán nuevos.');
    expect(within(dialogo).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    await userEvent.setup().click(within(dialogo).getByRole('button', { name: 'Desactivar' }));
    expect(onConfirmar).toHaveBeenCalled();
  });

  it('Escape cancela', async () => {
    const onCancelar = vi.fn();
    render(<ConfirmarCambioEstado tipo="ponencia" titulo="X" activar pendiente={false} error={null} onConfirmar={vi.fn()} onCancelar={onCancelar} />);
    await userEvent.setup().keyboard('{Escape}');
    expect(onCancelar).toHaveBeenCalled();
  });
});

function formulario(inicial?: TallerAdmin) {
  const props = { onGuardado: vi.fn(), onCancelar: vi.fn(), onSesionExpirada: vi.fn() };
  render(<FormularioTaller inicial={inicial} {...props} />);
  return { ...props, usuario: userEvent.setup() };
}

describe('FormularioTaller (RF-07, RF-08, RF-12)', () => {
  it('400: errores junto a cada campo y conserva lo escrito', async () => {
    simularServidor(() => ({
      estado: 400,
      cuerpo: { codigo: 'DATOS_INVALIDOS', campos: [{ campo: 'titulo', motivo: 'Ya existe en el servidor' }, { campo: 'cupos', motivo: 'Fuera de rango' }] },
    }));
    const { usuario } = formulario();
    await usuario.type(screen.getByLabelText('Título'), 'Nuevo taller');
    await usuario.type(screen.getByLabelText('Instructores'), 'Ing. X');
    await usuario.type(screen.getByLabelText('Fecha'), '2026-12-02');
    await usuario.type(screen.getByLabelText('Cupos'), '20');
    await usuario.click(screen.getByRole('button', { name: /registrar taller/i }));

    expect(await screen.findByText('Ya existe en el servidor')).toBeInTheDocument();
    expect(screen.getByText('Fuera de rango')).toBeInTheDocument();
    expect(screen.getByLabelText('Cupos')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Título')).toHaveValue('Nuevo taller');
    expect(screen.getByLabelText('Título')).toHaveFocus();
  });

  it('valida en el cliente: cupos < 1 y precio negativo no llegan al servidor', async () => {
    const { llamadas } = simularServidor(() => ({ estado: 201, cuerpo: TALLER }));
    const { usuario } = formulario();
    await usuario.type(screen.getByLabelText('Cupos'), '0');
    await usuario.clear(screen.getByLabelText('Precio estudiante'));
    await usuario.type(screen.getByLabelText('Precio estudiante'), '-5');
    await usuario.click(screen.getByRole('button', { name: /registrar taller/i }));
    expect(llamadas).toHaveLength(0);
    expect(screen.getByText(/título es obligatorio/i)).toBeInTheDocument();
    expect(screen.getByText(/debe ser un número entero entre 1 y 1000/i)).toBeInTheDocument();
    expect(screen.getByText(/monto ≥ 0/i)).toBeInTheDocument();
  });

  it('edición: manda la versión y muestra 409 CUPOS_MENORES_QUE_INSCRITOS junto al cupo', async () => {
    const { llamadas } = simularServidor(() => ({ estado: 409, cuerpo: { codigo: 'CUPOS_MENORES_QUE_INSCRITOS', inscritos: 12 } }));
    const { usuario, onGuardado } = formulario(TALLER);
    await usuario.clear(screen.getByLabelText('Cupos'));
    await usuario.type(screen.getByLabelText('Cupos'), '5');
    await usuario.click(screen.getByRole('button', { name: /guardar cambios/i }));

    expect(await screen.findByText(/ya tiene 12 inscritos/i)).toBeInTheDocument();
    const put = llamadas.find((l) => l.metodo === 'PUT')!;
    expect(put.url).toBe('/api/admin/talleres/4');
    expect(put.cuerpo).toMatchObject({ cupos: 5, version: 3 });
    expect(onGuardado).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Cupos')).toHaveValue('5');
  });

  it('409 VERSION_DESACTUALIZADA: recarga la versión sin perder el borrador y reenvía con la nueva', async () => {
    let puts = 0;
    const { llamadas } = simularServidor((l) => {
      if (l.metodo === 'GET' && l.url === '/api/admin/talleres') return { estado: 200, cuerpo: [{ ...TALLER, titulo: 'Cambiado por otra persona', version: 4 }] };
      if (l.metodo === 'PUT') {
        puts += 1;
        return puts === 1 ? { estado: 409, cuerpo: { codigo: 'VERSION_DESACTUALIZADA' } } : { estado: 200, cuerpo: { ...TALLER, titulo: 'Mi título', version: 5 } };
      }
      return { estado: 200, cuerpo: {} };
    });
    const { usuario, onGuardado } = formulario(TALLER);
    await usuario.clear(screen.getByLabelText('Título'));
    await usuario.type(screen.getByLabelText('Título'), 'Mi título');
    await usuario.click(screen.getByRole('button', { name: /guardar cambios/i }));

    expect(await screen.findByText(/otra persona modificó esta actividad/i)).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: /recargar actividad/i }));

    expect(await screen.findByText(/se cargó la versión 4/i)).toBeInTheDocument();
    expect(screen.getByText('Cambiado por otra persona')).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Mi título');

    await usuario.click(screen.getByRole('button', { name: /guardar cambios/i }));
    await waitFor(() => expect(onGuardado).toHaveBeenCalled());
    expect(llamadas.filter((l) => l.metodo === 'PUT').map((l) => (l.cuerpo as { version: number }).version)).toEqual([3, 4]);
  });

  it('401: avisa que la sesión expiró', async () => {
    simularServidor(() => ({ estado: 401, cuerpo: { codigo: 'NO_AUTENTICADO' } }));
    const { usuario, onSesionExpirada } = formulario(TALLER);
    await usuario.click(screen.getByRole('button', { name: /guardar cambios/i }));
    await waitFor(() => expect(onSesionExpirada).toHaveBeenCalled());
  });
});
