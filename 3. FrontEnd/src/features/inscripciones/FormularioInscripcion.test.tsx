import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { diferida, simularServidor, type RespuestaSimulada } from '../../test/fetchSimulado';
import type { Catalogo } from '../catalogo/tipos';
import { FormularioInscripcion } from './FormularioInscripcion';

const CATALOGO: Catalogo = {
  pase: { ESTUDIANTE: '20.00', PUBLICO_GENERAL: '30.00' },
  ponencias: [],
  talleres: [
    { id: 4, titulo: 'PROGRAMACIÓN DE RED - SDN', instructores: 'Ing. Demo', fecha: '2026-12-02', cuposDisponibles: 1, agotado: false, precios: { ESTUDIANTE: '30.00', PUBLICO_GENERAL: '40.00' } },
    { id: 5, titulo: 'Taller lleno', instructores: 'Ing. Otro', fecha: '2026-12-02', cuposDisponibles: 0, agotado: true, precios: { ESTUDIANTE: '30.00', PUBLICO_GENERAL: '40.00' } },
  ],
};

function montar(props: Partial<Parameters<typeof FormularioInscripcion>[0]> = {}) {
  const onCreada = vi.fn();
  const onRecargarCatalogo = vi.fn();
  render(<FormularioInscripcion catalogo={CATALOGO} onCreada={onCreada} onRecargarCatalogo={onRecargarCatalogo} {...props} />);
  return { onCreada, onRecargarCatalogo, usuario: userEvent.setup() };
}

async function completar(usuario: ReturnType<typeof userEvent.setup>, { taller = true } = {}) {
  await usuario.type(screen.getByLabelText(/^código universitario/i), 'DEMO0001');
  await usuario.type(screen.getByLabelText('Número de DNI'), '00123456');
  await usuario.type(screen.getByLabelText(/nombres y apellidos/i), 'Ana Demo');
  await usuario.type(screen.getByLabelText(/correo electrónico/i), 'ana@example.org');
  if (taller) await usuario.click(screen.getByRole('radio', { name: /PROGRAMACIÓN DE RED - SDN/ }));
  await usuario.click(screen.getByRole('checkbox', { name: /acepto el aviso/i }));
}

describe('SelectorCategoria', () => {
  it('pide el código universitario solo para Estudiante y actualiza precios y total', async () => {
    const { usuario } = montar();
    expect(screen.getByLabelText(/^código universitario/i)).toBeInTheDocument();
    await usuario.click(screen.getByRole('radio', { name: /PROGRAMACIÓN DE RED - SDN/ }));
    expect(screen.getByText('Total de referencia').nextSibling).toHaveTextContent('S/ 50,00');

    await usuario.click(screen.getByRole('radio', { name: /público general/i }));
    expect(screen.queryByLabelText(/^código universitario/i)).not.toBeInTheDocument();
    expect(screen.getByText('Total de referencia').nextSibling).toHaveTextContent('S/ 70,00');
  });
});

describe('SelectorTaller', () => {
  it('deshabilita los talleres agotados', () => {
    montar();
    expect(screen.getByRole('radio', { name: /Taller lleno/ })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /PROGRAMACIÓN DE RED/ })).toBeEnabled();
    expect(screen.getByRole('radio', { name: /solo pase/i })).toBeChecked();
  });
});

describe('FormularioInscripcion (RF-02, RF-06)', () => {
  it('valida en el cliente sin enviar nada y enfoca el primer error', async () => {
    const { llamadas } = simularServidor(() => ({ estado: 201, cuerpo: {} }));
    const { usuario } = montar();
    await usuario.click(screen.getByRole('button', { name: /confirmar inscripción/i }));

    expect(llamadas).toHaveLength(0);
    expect(screen.getByLabelText('Número de DNI')).toHaveFocus();
    expect(screen.getByText(/exactamente 8 dígitos/i)).toBeInTheDocument();
    expect(screen.getByText(/debes aceptar el aviso/i)).toBeInTheDocument();
  });

  it('envía sin precio, deshabilita el botón mientras espera y entrega el monto del servidor', async () => {
    const respuesta = diferida<RespuestaSimulada>();
    const { llamadas } = simularServidor(() => respuesta.promesa);
    const { usuario, onCreada } = montar();
    await completar(usuario);
    await usuario.click(screen.getByRole('button', { name: /confirmar inscripción/i }));

    const boton = screen.getByRole('button', { name: /enviando/i });
    expect(boton).toBeDisabled();
    expect(llamadas[0]!.cuerpo).toEqual({
      dni: '00123456',
      nombres: 'Ana Demo',
      correo: 'ana@example.org',
      categoria: 'ESTUDIANTE',
      codigoUniversitario: 'DEMO0001',
      tallerId: 4,
    });
    expect(JSON.stringify(llamadas[0]!.cuerpo)).not.toMatch(/precio|monto/);

    respuesta.resolver({ estado: 201, cuerpo: { inscripcionId: 7, monto: '50.00', estado: 'PENDIENTE_DE_PAGO' } });
    await waitFor(() => expect(onCreada).toHaveBeenCalled());
    expect(onCreada.mock.calls[0]![0]).toMatchObject({ inscripcionId: 7, monto: '50.00', estado: 'PENDIENTE_DE_PAGO', tallerTitulo: 'PROGRAMACIÓN DE RED - SDN' });
  });

  it('409 CUENTA_EXISTENTE: mensaje específico y el formulario sigue editable con lo escrito', async () => {
    simularServidor(() => ({ estado: 409, cuerpo: { codigo: 'CUENTA_EXISTENTE' } }));
    const { usuario, onCreada } = montar();
    await completar(usuario);
    await usuario.click(screen.getByRole('button', { name: /confirmar inscripción/i }));

    expect(await screen.findByText(/ya existe una inscripción con ese dni o ese correo/i)).toBeInTheDocument();
    expect(onCreada).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/nombres y apellidos/i)).toHaveValue('Ana Demo');
    expect(screen.getByLabelText(/nombres y apellidos/i)).toBeEnabled();
    expect(screen.queryByText(/S\/ 50,00/)).toBeInTheDocument(); // solo el total de referencia
    expect(screen.queryByText(/pendiente de pago/i)).not.toBeInTheDocument();
  });

  it('409 SIN_CUPOS: ofrece inscribirse solo al pase y pide recargar el catálogo', async () => {
    simularServidor(() => ({ estado: 409, cuerpo: { codigo: 'SIN_CUPOS' } }));
    const { usuario, onRecargarCatalogo } = montar();
    await completar(usuario);
    await usuario.click(screen.getByRole('button', { name: /confirmar inscripción/i }));

    const alerta = await screen.findByText(/se quedó sin cupos/i);
    expect(onRecargarCatalogo).toHaveBeenCalled();
    await usuario.click(within(alerta.closest('[role="alert"]') as HTMLElement).getByRole('button', { name: /solo al pase/i }));
    expect(screen.getByRole('radio', { name: /solo pase/i })).toBeChecked();
  });

  it('409 TALLER_INACTIVO: mensaje de taller no disponible con alternativa', async () => {
    simularServidor(() => ({ estado: 409, cuerpo: { codigo: 'TALLER_INACTIVO' } }));
    const { usuario } = montar();
    await completar(usuario);
    await usuario.click(screen.getByRole('button', { name: /confirmar inscripción/i }));
    expect(await screen.findByText(/ya no está disponible/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /solo al pase/i })).toBeInTheDocument();
  });

  it('400 DATOS_INVALIDOS: muestra el motivo junto al campo indicado por el servidor', async () => {
    simularServidor(() => ({ estado: 400, cuerpo: { codigo: 'DATOS_INVALIDOS', campos: [{ campo: 'correo', motivo: 'Formato de correo no válido' }] } }));
    const { usuario } = montar();
    await completar(usuario, { taller: false });
    await usuario.click(screen.getByRole('button', { name: /confirmar inscripción/i }));

    expect(await screen.findByText('Formato de correo no válido')).toBeInTheDocument();
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveFocus();
  });

  it('preselecciona el taller indicado en la URL si tiene cupos', () => {
    montar({ tallerInicial: 4 });
    expect(screen.getByRole('radio', { name: /PROGRAMACIÓN DE RED/ })).toBeChecked();
  });
});
