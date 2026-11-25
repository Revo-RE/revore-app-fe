// Semanas ISO en formato '2026-S48' (siempre con dos dígitos).
//
// Solo sirven para mostrar y navegar. La semana en curso la da la base
// (`consolas_semana_actual`) y el sellado lo decide el trigger, no esta utilidad.
//
// Todo se calcula con fechas de calendario ('YYYY-MM-DD') sobre UTC, sin horas,
// para que la zona horaria del navegador no recorra un día.

export const PATRON_SEMANA = /^(\d{4})-S(\d{2})$/;

const DIA_MS = 86_400_000;
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export interface Semana {
  anio: number;
  numero: number;
}

function aUTC(fecha: string): number {
  const [a, m, d] = fecha.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
}

function aFecha(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** 0 = lunes … 6 = domingo. */
function diaISO(ms: number): number {
  return (new Date(ms).getUTCDay() + 6) % 7;
}

/** Lunes de la semana 1 ISO del año (la semana que contiene el 4 de enero). */
function lunesSemana1(anio: number): number {
  const cuatroEnero = Date.UTC(anio, 0, 4);
  return cuatroEnero - diaISO(cuatroEnero) * DIA_MS;
}

export function formatearSemana(anio: number, numero: number): string {
  return `${anio}-S${String(numero).padStart(2, '0')}`;
}

/** 52 o 53: el 28 de diciembre siempre cae en la última semana ISO. */
export function semanasDelAnio(anio: number): number {
  return parsearSemanaSinValidar(semanaDeFecha(aFecha(Date.UTC(anio, 11, 28)))).numero;
}

function parsearSemanaSinValidar(semana: string): Semana {
  const m = PATRON_SEMANA.exec(semana)!;
  return { anio: Number(m[1]), numero: Number(m[2]) };
}

/** Regresa null si el texto no es una semana ISO que exista. */
export function parsearSemana(semana: string): Semana | null {
  const m = PATRON_SEMANA.exec(semana);
  if (!m) return null;
  const anio = Number(m[1]);
  const numero = Number(m[2]);
  if (numero < 1 || numero > semanasDelAnio(anio)) return null;
  return { anio, numero };
}

export function esSemanaValida(semana: string): boolean {
  return parsearSemana(semana) !== null;
}

/** Semana ISO de una fecha de calendario 'YYYY-MM-DD'. */
export function semanaDeFecha(fecha: string): string {
  const ms = aUTC(fecha);
  const jueves = ms + (3 - diaISO(ms)) * DIA_MS;
  const anio = new Date(jueves).getUTCFullYear();
  const numero = Math.floor((jueves - lunesSemana1(anio)) / (7 * DIA_MS)) + 1;
  return formatearSemana(anio, numero);
}

/** Lunes y domingo de la semana, como fechas 'YYYY-MM-DD'. */
export function rangoDe(semana: string): { lunes: string; domingo: string } {
  const s = parsearSemana(semana);
  if (!s) throw new Error(`Semana inválida: ${semana}`);
  const lunes = lunesSemana1(s.anio) + (s.numero - 1) * 7 * DIA_MS;
  return { lunes: aFecha(lunes), domingo: aFecha(lunes + 6 * DIA_MS) };
}

export function desplazarSemana(semana: string, semanas: number): string {
  const { lunes } = rangoDe(semana);
  return semanaDeFecha(aFecha(aUTC(lunes) + semanas * 7 * DIA_MS));
}

export const semanaAnterior = (semana: string): string => desplazarSemana(semana, -1);
export const semanaSiguiente = (semana: string): string => desplazarSemana(semana, 1);

/** Con el formato de dos dígitos, el orden alfabético es el cronológico. */
export function compararSemanas(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Ej. '23–29 nov 2026', '26 oct – 1 nov 2026', '28 dic 2026 – 3 ene 2027'. */
export function etiquetaRango(semana: string): string {
  const { lunes, domingo } = rangoDe(semana);
  const [a1, m1, d1] = lunes.split('-').map(Number);
  const [a2, m2, d2] = domingo.split('-').map(Number);
  if (a1 !== a2) return `${d1} ${MESES[m1 - 1]} ${a1} – ${d2} ${MESES[m2 - 1]} ${a2}`;
  if (m1 !== m2) return `${d1} ${MESES[m1 - 1]} – ${d2} ${MESES[m2 - 1]} ${a2}`;
  return `${d1}–${d2} ${MESES[m2 - 1]} ${a2}`;
}
