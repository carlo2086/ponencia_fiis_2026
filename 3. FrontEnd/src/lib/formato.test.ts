import { describe, expect, it } from 'vitest';
import { aCentimos, fechaCorta, formatearMonto, rangoFechas, sumarMontos } from './formato';

describe('formato de montos', () => {
  it('suma en céntimos sin errores de coma flotante', () => {
    expect(sumarMontos('20.00', '30.00')).toBe('50.00');
    expect(sumarMontos('0.10', '0.20')).toBe('0.30');
    expect(aCentimos('30.5')).toBe(3050);
  });

  it('muestra soles con coma decimal', () => {
    expect(formatearMonto('50.00')).toBe('S/ 50,00');
    expect(formatearMonto('1234.50')).toBe('S/ 1.234,50');
  });
});

describe('formato de fechas', () => {
  it('interpreta AAAA-MM-DD como día de calendario, sin corrimiento por zona horaria', () => {
    expect(fechaCorta('2026-12-03')).toBe('Jueves 3 Dic');
    expect(fechaCorta('2026-12-01')).toBe('Martes 1 Dic');
  });

  it('resume el periodo del ciclo', () => {
    expect(rangoFechas('2026-12-01', '2026-12-02')).toBe('Mar 01 – Mié 02 Dic');
    expect(rangoFechas('2026-11-30', '2026-12-01')).toBe('Lun 30 Nov – Mar 01 Dic');
  });
});
