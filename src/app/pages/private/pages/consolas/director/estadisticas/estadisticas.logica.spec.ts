import type { FilaEstadistica } from '../../datos/estadisticas.repo';
import {
  UMBRALES_ESTADISTICAS,
  colorDeFila,
  colorPorcentaje,
  colorVencidos,
  compromisosPct,
  cuatroSemanas,
  etiquetaCorta,
  notaSaltadas,
  peorColor,
  porcentaje,
  rutinaPct,
  semanaEnCurso,
  semanasConDatos,
  tarjetas,
  tooltipCompromisos,
  tooltipRutina,
} from './estadisticas.logica';

function fila(parcial: Partial<FilaEstadistica>): FilaEstadistica {
  return {
    semana: '2026-S48',
    csa_nombre: 'Gina',
    es_prueba: false,
    en_curso: false,
    proyectos: 4,
    rutina_total: 10,
    rutina_hechas: 9,
    rutina_saltadas: 0,
    compromisos_vencen: 9,
    compromisos_a_tiempo: 7,
    vencidos_sin_gestion: 0,
    ...parcial,
  };
}

describe('consolas · estadísticas (lógica)', () => {
  it('los umbrales son los provisionales', () => {
    expect(UMBRALES_ESTADISTICAS.porcentaje).toEqual({ verde: 80, ambar: 65 });
    expect(UMBRALES_ESTADISTICAS.vencidosSinGestion).toEqual({ ambarDesde: 1, rojoDesde: 3 });
  });

  it('porcentajes: las saltadas no entran a la rutina; sin base es "—" (null)', () => {
    expect(rutinaPct(fila({ rutina_total: 10, rutina_hechas: 8, rutina_saltadas: 2 }))).toBe(100);
    expect(rutinaPct(fila({ rutina_total: 2, rutina_hechas: 0, rutina_saltadas: 2 }))).toBeNull();
    expect(compromisosPct(fila({ compromisos_vencen: 9, compromisos_a_tiempo: 7 }))).toBe(78);
    expect(compromisosPct(fila({ compromisos_vencen: 0 }))).toBeNull();
    expect(porcentaje(1, 3)).toBe(33);
  });

  it('colores por umbral; la semana en curso y los "—" son neutros', () => {
    expect(colorPorcentaje(80, false)).toBe('verde');
    expect(colorPorcentaje(79, false)).toBe('ambar');
    expect(colorPorcentaje(65, false)).toBe('ambar');
    expect(colorPorcentaje(64, false)).toBe('rojo');
    expect(colorPorcentaje(100, true)).toBe('neutral');
    expect(colorPorcentaje(null, false)).toBe('neutral');
    expect(colorVencidos(0, false)).toBe('verde');
    expect(colorVencidos(2, false)).toBe('ambar');
    expect(colorVencidos(3, false)).toBe('rojo');
    expect(colorVencidos(5, true)).toBe('neutral');
  });

  it('el borde de la fila es el peor de rutina y compromisos', () => {
    expect(peorColor('verde', 'rojo')).toBe('rojo');
    expect(peorColor('neutral', 'ambar')).toBe('ambar');
    expect(colorDeFila(fila({ rutina_hechas: 9, compromisos_a_tiempo: 5 }))).toBe('rojo'); // 90 % y 56 %
    expect(colorDeFila(fila({ compromisos_vencen: 0 }))).toBe('verde'); // solo rutina
    expect(colorDeFila(fila({ rutina_total: 0, rutina_hechas: 0, compromisos_vencen: 0 }))).toBe('neutral');
    expect(colorDeFila(fila({ en_curso: true, compromisos_a_tiempo: 0 }))).toBe('neutral');
  });

  it('chips: las semanas con rutina, de la más vieja a la más nueva', () => {
    const filas = [
      fila({ semana: '2026-S49', en_curso: true }),
      fila({ semana: '2026-S46', rutina_total: 0 }),
      fila({ semana: '2026-S46', csa_nombre: 'PRUEBA', rutina_total: 0 }),
      fila({ semana: '2026-S47' }),
      fila({ semana: '2026-S48' }),
    ];
    expect(semanasConDatos(filas)).toEqual(['2026-S47', '2026-S48', '2026-S49']);
    expect(semanaEnCurso(filas)).toBe('2026-S49');
    expect(etiquetaCorta('2026-S49')).toBe('S49');
  });

  it('tarjetas: sumas de la empresa sin PRUEBA', () => {
    const t = tarjetas([
      fila({ rutina_total: 10, rutina_hechas: 8, rutina_saltadas: 1, compromisos_vencen: 4, compromisos_a_tiempo: 4 }),
      fila({ csa_nombre: 'Carlos', rutina_total: 5, rutina_hechas: 3, rutina_saltadas: 0, compromisos_vencen: 6, compromisos_a_tiempo: 3 }),
      fila({ csa_nombre: 'PRUEBA', es_prueba: true, rutina_total: 3, rutina_hechas: 0, rutina_saltadas: 3, compromisos_vencen: 10, compromisos_a_tiempo: 0 }),
    ]);
    expect(t).toEqual({ rutina: 79, compromisos: 70, saltadas: 1, enCurso: false }); // 11/14, 7/10
    expect(tarjetas([fila({ compromisos_vencen: 0, rutina_total: 0, rutina_hechas: 0 })])).toEqual({
      rutina: null,
      compromisos: null,
      saltadas: 0,
      enCurso: false,
    });
  });

  it('4 semanas: una barra por semana; sin rutina es hueco; la en curso, neutra', () => {
    const filas = [
      fila({ semana: '2026-S46', rutina_total: 0, rutina_hechas: 0 }),
      fila({ semana: '2026-S47', rutina_total: 3, rutina_hechas: 3 }),
      fila({ semana: '2026-S48', rutina_total: 4, rutina_hechas: 2 }),
      fila({ semana: '2026-S49', rutina_total: 4, rutina_hechas: 1, en_curso: true }),
      fila({ semana: '2026-S49', csa_nombre: 'Carlos' }),
    ];
    const barras = cuatroSemanas(filas, 'Gina');
    expect(barras.map(b => [b.pct, b.color])).toEqual([
      [null, 'neutral'],
      [100, 'verde'],
      [50, 'rojo'],
      [25, 'neutral'],
    ]);
    expect(barras[1].tooltip).toBe('S47 · 3/3 · 100%');
    expect(barras[0].tooltip).toBe('S46 · sin rutina');
  });

  it('tooltips y nota de saltadas', () => {
    expect(tooltipRutina(fila({ rutina_total: 10, rutina_hechas: 9, rutina_saltadas: 0 }))).toBe('9 hechas · 1 pendiente · 0 saltadas');
    expect(tooltipRutina(fila({ rutina_total: 3, rutina_hechas: 1, rutina_saltadas: 1 }))).toBe('1 hecha · 1 pendiente · 1 saltada');
    expect(tooltipCompromisos(fila({}))).toBe('7 de 9 a tiempo');
    expect(notaSaltadas(fila({ rutina_saltadas: 1 }))).toBe('· 1 saltada');
    expect(notaSaltadas(fila({ rutina_saltadas: 2 }))).toBe('· 2 saltadas');
    expect(notaSaltadas(fila({}))).toBe('');
  });
});
