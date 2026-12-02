import {
  compararSemanas,
  etiquetaDia,
  etiquetaFecha,
  etiquetaFechaHora,
  etiquetaMomento,
  etiquetaRango,
  fechaEnMexico,
  parsearSemana,
  rangoDe,
  semanaAnterior,
  semanaDeFecha,
  semanaSiguiente,
  semanasDelAnio,
} from './semana';

describe('consolas · semana', () => {
  it('calcula la semana ISO de una fecha', () => {
    expect(semanaDeFecha('2026-11-23')).toBe('2026-S48'); // lunes
    expect(semanaDeFecha('2026-11-25')).toBe('2026-S48');
    expect(semanaDeFecha('2026-11-29')).toBe('2026-S48'); // domingo
    expect(semanaDeFecha('2026-11-30')).toBe('2026-S49');
  });

  it('respeta el cambio de año (2026 tiene 53 semanas)', () => {
    expect(semanaDeFecha('2026-12-31')).toBe('2026-S53');
    expect(semanaDeFecha('2027-01-01')).toBe('2026-S53');
    expect(semanaDeFecha('2027-01-03')).toBe('2026-S53');
    expect(semanaDeFecha('2027-01-04')).toBe('2027-S01');
    expect(semanaDeFecha('2021-01-01')).toBe('2020-S53');
    expect(semanaDeFecha('2024-12-30')).toBe('2025-S01');
  });

  it('cuenta las semanas de cada año', () => {
    expect(semanasDelAnio(2020)).toBe(53);
    expect(semanasDelAnio(2025)).toBe(52);
    expect(semanasDelAnio(2026)).toBe(53);
    expect(semanasDelAnio(2027)).toBe(52);
  });

  it('valida el formato y que la semana exista', () => {
    expect(parsearSemana('2026-S48')).toEqual({ anio: 2026, numero: 48 });
    expect(parsearSemana('2026-S53')).toEqual({ anio: 2026, numero: 53 });
    expect(parsearSemana('2027-S53')).toBeNull();
    expect(parsearSemana('2026-S00')).toBeNull();
    expect(parsearSemana('2026-S5')).toBeNull();
    expect(parsearSemana('2026-W48')).toBeNull();
    expect(parsearSemana('')).toBeNull();
  });

  it('da el lunes y el domingo de la semana', () => {
    expect(rangoDe('2026-S48')).toEqual({ lunes: '2026-11-23', domingo: '2026-11-29' });
    expect(rangoDe('2026-S53')).toEqual({ lunes: '2026-12-28', domingo: '2027-01-03' });
    expect(rangoDe('2027-S01')).toEqual({ lunes: '2027-01-04', domingo: '2027-01-10' });
    expect(() => rangoDe('2027-S53')).toThrowError(/inválida/);
  });

  it('navega a la semana anterior y siguiente, cruzando años', () => {
    expect(semanaSiguiente('2026-S48')).toBe('2026-S49');
    expect(semanaAnterior('2026-S48')).toBe('2026-S47');
    expect(semanaSiguiente('2026-S53')).toBe('2027-S01');
    expect(semanaAnterior('2027-S01')).toBe('2026-S53');
    expect(semanaAnterior('2026-S01')).toBe('2025-S52');
  });

  it('ordena semanas como texto', () => {
    expect(compararSemanas('2026-S09', '2026-S10')).toBe(-1);
    expect(compararSemanas('2027-S01', '2026-S53')).toBe(1);
    expect(compararSemanas('2026-S48', '2026-S48')).toBe(0);
  });

  it('da la fecha en la hora del centro de México', () => {
    expect(fechaEnMexico(new Date('2026-11-26T05:00:00Z'))).toBe('2026-11-25'); // 23:00 del 25
    expect(fechaEnMexico(new Date('2026-11-26T06:00:00Z'))).toBe('2026-11-26');
  });

  it('arma etiquetas de día y de momento', () => {
    expect(etiquetaDia('2026-11-23')).toBe('lun 23');
    expect(etiquetaDia('2026-11-29')).toBe('dom 29');
    expect(etiquetaMomento('2026-11-25T18:05:00Z')).toBe('mié 25, 12:05');
    expect(etiquetaMomento('no-es-fecha')).toBe('');
  });

  it('arma fecha y fecha con hora', () => {
    expect(etiquetaFecha('2026-12-02')).toBe('2 dic 2026');
    expect(etiquetaFechaHora('2026-12-02')).toBe('2 dic 2026');
    expect(etiquetaFechaHora('2026-12-02T15:15:00Z')).toBe('2 dic 2026, 09:15');
    expect(etiquetaFechaHora('nada')).toBe('');
  });

  it('arma la etiqueta del rango', () => {
    expect(etiquetaRango('2026-S48')).toBe('23–29 nov 2026');
    expect(etiquetaRango('2026-S44')).toBe('26 oct – 1 nov 2026');
    expect(etiquetaRango('2026-S53')).toBe('28 dic 2026 – 3 ene 2027');
  });
});
