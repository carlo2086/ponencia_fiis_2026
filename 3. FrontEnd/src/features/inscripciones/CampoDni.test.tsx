import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CampoDni } from './CampoDni';
import { interpretarLectura } from './lecturaDni';

function Envoltorio({ alEnviar }: { alEnviar: () => void }) {
  const [dni, setDni] = useState('');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        alEnviar();
      }}
    >
      <CampoDni valor={dni} onCambio={setDni} />
      <button type="submit">Confirmar inscripción</button>
    </form>
  );
}

describe('interpretarLectura', () => {
  it('acepta 8 dígitos, conserva los ceros y tolera el retorno final del lector', () => {
    expect(interpretarLectura('00123456')).toEqual({ valida: true, dni: '00123456' });
    expect(interpretarLectura('00123456\r\n')).toEqual({ valida: true, dni: '00123456' });
  });

  it('rechaza cualquier otro formato', () => {
    for (const cruda of ['1234567', '123456789', 'ABC12345', '', '0012-3456']) {
      expect(interpretarLectura(cruda)).toEqual({ valida: false });
    }
  });
});

describe('CampoDni (RF-05)', () => {
  it('una lectura válida completa el DNI con ceros iniciales y NO envía el formulario', async () => {
    const usuario = userEvent.setup();
    const alEnviar = vi.fn();
    render(<Envoltorio alEnviar={alEnviar} />);

    await usuario.click(screen.getByRole('button', { name: /escanear dni/i }));
    const captura = screen.getByLabelText(/captura del lector/i);
    await usuario.type(captura, '00123456{Enter}');

    expect(screen.getByLabelText('Número de DNI')).toHaveValue('00123456');
    expect(captura).toHaveValue(''); // la lectura cruda se descarta
    expect(screen.getByRole('status')).toHaveTextContent('DNI 00123456 reconocido');
    expect(alEnviar).not.toHaveBeenCalled();
  });

  it('una lectura inválida limpia el valor anterior, avisa y permite reintentar', async () => {
    const usuario = userEvent.setup();
    const alEnviar = vi.fn();
    render(<Envoltorio alEnviar={alEnviar} />);

    await usuario.click(screen.getByRole('button', { name: /escanear dni/i }));
    const captura = screen.getByLabelText(/captura del lector/i);
    await usuario.type(captura, '00123456{Enter}');
    await usuario.type(captura, 'XX-basura{Enter}');

    expect(screen.getByLabelText('Número de DNI')).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent(/no se reconoció la lectura/i);
    expect(alEnviar).not.toHaveBeenCalled();

    await usuario.type(captura, '87654321{Enter}');
    expect(screen.getByLabelText('Número de DNI')).toHaveValue('87654321');
  });

  it('el ingreso manual es texto numérico: conserva ceros, descarta letras y Enter no envía', async () => {
    const usuario = userEvent.setup();
    const alEnviar = vi.fn();
    render(<Envoltorio alEnviar={alEnviar} />);

    const campo = screen.getByLabelText('Número de DNI');
    expect(campo).toHaveAttribute('type', 'text');
    expect(campo).toHaveAttribute('inputmode', 'numeric');
    await usuario.type(campo, '0a0b123456{Enter}');

    expect(campo).toHaveValue('00123456');
    expect(alEnviar).not.toHaveBeenCalled();
  });
});
