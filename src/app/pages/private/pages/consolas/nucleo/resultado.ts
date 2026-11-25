import type { ErrorConsola } from './errores';

/**
 * Lo que regresa toda la capa de datos. Las pantallas nunca ven un
 * PostgrestError crudo: o reciben los datos, o un error ya traducido.
 */
export type Resultado<T> = { ok: true; datos: T } | { ok: false; error: ErrorConsola };

export function exito<T>(datos: T): Resultado<T> {
  return { ok: true, datos };
}

export function fallo<T = never>(error: ErrorConsola): Resultado<T> {
  return { ok: false, error };
}
