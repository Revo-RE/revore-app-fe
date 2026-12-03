// Lógica pura de Estadísticas (vista del director). Sin Angular ni Supabase.
// Los conteos los hace la base (consolas_estadisticas); aquí solo se suman,
// se sacan porcentajes y se colorean con los umbrales.
import type { FilaEstadistica } from '../../datos/estadisticas.repo';

/**
 * Umbrales del semáforo de estadísticas.
 * PROVISIONAL: pendiente de firma de Pancho.
 */
export const UMBRALES_ESTADISTICAS = {
  /** Porcentajes: verde ≥ 80 %, ámbar 65–79 %, rojo < 65 %. */
  porcentaje: { verde: 80, ambar: 65 },
  /** Vencidos sin gestión: verde 0, ámbar 1–2, rojo ≥ 3. */
  vencidosSinGestion: { ambarDesde: 1, rojoDesde: 3 },
} as const;

export type Color = 'verde' | 'ambar' | 'rojo' | 'neutral';

const GRAVEDAD: Record<Color, number> = { neutral: 0, verde: 1, ambar: 2, rojo: 3 };

// ─── Números ───────────────────────────────────────────────────────────────

/** Porcentaje redondeado, o null si no hay base (se muestra "—"). */
export function porcentaje(parte: number, total: number): number | null {
  return total > 0 ? Math.round((parte / total) * 100) : null;
}

/** La base de la rutina: las saltadas se cuentan aparte y no entran al porcentaje. */
export function rutinaBase(f: Pick<FilaEstadistica, 'rutina_total' | 'rutina_saltadas'>): number {
  return Math.max(f.rutina_total - f.rutina_saltadas, 0);
}

export function rutinaPct(f: FilaEstadistica): number | null {
  return porcentaje(f.rutina_hechas, rutinaBase(f));
}

export function compromisosPct(f: FilaEstadistica): number | null {
  return porcentaje(f.compromisos_a_tiempo, f.compromisos_vencen);
}

// ─── Colores ───────────────────────────────────────────────────────────────

/** Semana en curso (cifras parciales) o sin dato: neutral. */
export function colorPorcentaje(p: number | null, enCurso: boolean): Color {
  if (enCurso || p === null) return 'neutral';
  if (p >= UMBRALES_ESTADISTICAS.porcentaje.verde) return 'verde';
  if (p >= UMBRALES_ESTADISTICAS.porcentaje.ambar) return 'ambar';
  return 'rojo';
}

export function colorVencidos(n: number, enCurso: boolean): Color {
  if (enCurso) return 'neutral';
  if (n >= UMBRALES_ESTADISTICAS.vencidosSinGestion.rojoDesde) return 'rojo';
  if (n >= UMBRALES_ESTADISTICAS.vencidosSinGestion.ambarDesde) return 'ambar';
  return 'verde';
}

/** El peor de los dos (rojo > ámbar > verde > neutral). */
export function peorColor(a: Color, b: Color): Color {
  return GRAVEDAD[a] >= GRAVEDAD[b] ? a : b;
}

/** Borde de la fila: el peor de "Rutina de la semana" y "Compromisos a tiempo". */
export function colorDeFila(f: FilaEstadistica): Color {
  return peorColor(colorPorcentaje(rutinaPct(f), f.en_curso), colorPorcentaje(compromisosPct(f), f.en_curso));
}

// ─── Semanas ───────────────────────────────────────────────────────────────

/** '2026-S48' → 'S48'. */
export function etiquetaCorta(semana: string): string {
  return semana.slice(5);
}

/**
 * Las semanas para los chips, de la más vieja a la más nueva. Se esconde una
 * semana si ninguna fila tiene rutina (semanas antes de que arrancaran las consolas).
 */
export function semanasConDatos(filas: FilaEstadistica[]): string[] {
  const semanas = [...new Set(filas.map(f => f.semana))].sort();
  return semanas.filter(s => filas.some(f => f.semana === s && f.rutina_total > 0));
}

/** La semana en curso según la base (o la más nueva, si ninguna viene marcada). */
export function semanaEnCurso(filas: FilaEstadistica[]): string | null {
  return filas.find(f => f.en_curso)?.semana ?? [...filas.map(f => f.semana)].sort().at(-1) ?? null;
}

export function filasDeSemana(filas: FilaEstadistica[], semana: string): FilaEstadistica[] {
  return filas.filter(f => f.semana === semana);
}

// ─── Tarjetas ──────────────────────────────────────────────────────────────

export interface Tarjetas {
  rutina: number | null;
  compromisos: number | null;
  saltadas: number;
  enCurso: boolean;
}

/** Totales de la empresa en la semana elegida, sin la cuenta de prueba. */
export function tarjetas(filasSemana: FilaEstadistica[]): Tarjetas {
  const reales = filasSemana.filter(f => !f.es_prueba);
  const suma = (fn: (f: FilaEstadistica) => number) => reales.reduce((t, f) => t + fn(f), 0);
  return {
    rutina: porcentaje(suma(f => f.rutina_hechas), suma(rutinaBase)),
    compromisos: porcentaje(suma(f => f.compromisos_a_tiempo), suma(f => f.compromisos_vencen)),
    saltadas: suma(f => f.rutina_saltadas),
    enCurso: filasSemana.some(f => f.en_curso),
  };
}

// ─── Columna "4 semanas" ───────────────────────────────────────────────────

export interface BarraSemana {
  semana: string;
  /** null = semana sin rutina (hueco vacío). */
  pct: number | null;
  color: Color;
  tooltip: string;
}

/** Las 4 barras de un CSA, de la más vieja a la más nueva. */
export function cuatroSemanas(filas: FilaEstadistica[], csa: string): BarraSemana[] {
  const semanas = [...new Set(filas.map(f => f.semana))].sort();
  return semanas.map(semana => {
    const f = filas.find(x => x.semana === semana && x.csa_nombre === csa);
    const corta = etiquetaCorta(semana);
    if (!f || rutinaBase(f) === 0) {
      return { semana, pct: null, color: 'neutral' as Color, tooltip: `${corta} · sin rutina` };
    }
    const pct = rutinaPct(f);
    return {
      semana,
      pct,
      color: colorPorcentaje(pct, f.en_curso),
      tooltip: `${corta} · ${f.rutina_hechas}/${rutinaBase(f)} · ${pct}%${f.en_curso ? ' · en curso' : ''}`,
    };
  });
}

// ─── Textos ────────────────────────────────────────────────────────────────

function plural(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** "9 hechas · 1 pendiente · 0 saltadas". */
export function tooltipRutina(f: FilaEstadistica): string {
  const pendientes = Math.max(f.rutina_total - f.rutina_hechas - f.rutina_saltadas, 0);
  return `${plural(f.rutina_hechas, 'hecha', 'hechas')} · ${plural(pendientes, 'pendiente', 'pendientes')} · ${plural(f.rutina_saltadas, 'saltada', 'saltadas')}`;
}

/** "7 de 9 a tiempo". */
export function tooltipCompromisos(f: FilaEstadistica): string {
  return `${f.compromisos_a_tiempo} de ${f.compromisos_vencen} a tiempo`;
}

/** "· 1 saltada" (vacío si no hay). */
export function notaSaltadas(f: FilaEstadistica): string {
  return f.rutina_saltadas ? `· ${plural(f.rutina_saltadas, 'saltada', 'saltadas')}` : '';
}

/** Definiciones para los encabezados (las mismas que usa la base). */
export const DEFINICIONES = {
  proyectos: 'Proyectos que lleva el CSA en su rutina de esa semana.',
  rutina:
    'Instancias de rutina de la semana. «Hechas» = marcadas como hechas antes de que cerrara la semana. Las saltadas se cuentan aparte y no entran al porcentaje.',
  compromisos:
    'Compromisos que vencían esa semana y ya se cerraron (cumplida o no cumplida) o ya vencieron. Los que vencen después todavía no cuentan; los cancelados nunca. «A tiempo» = cumplidos en o antes de la fecha.',
  vencidos:
    'Foto de hoy, igual para todas las semanas: compromisos abiertos, vencidos y sin tocar desde que vencieron.',
  cuatroSemanas: '% de rutina hecha en las 4 semanas que terminan en la semana elegida, de la más vieja a la más nueva.',
} as const;
