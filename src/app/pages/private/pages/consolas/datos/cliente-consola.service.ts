import { Injectable, inject } from '@angular/core';
import type { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseService } from '@revore/services/supabase.service';
import type { Database } from '../nucleo/supabase.types';
import { errorSinEfecto, traducirError } from '../nucleo/errores';
import { exito, fallo, type Resultado } from '../nucleo/resultado';

// ═══════════════════════════════════════════════════════════════════════════
// Único punto de acceso a la base para las consolas.
//
// Reglas (docs/PLAN_CONSOLAS.md §3.4):
//   - Usa el cliente de SupabaseService, con la sesión del usuario. RLS y los
//     triggers son la autorización. Nada de service role, llave secreta ni
//     backend para datos de consola.
//   - Solo las tablas y funciones de las listas de abajo. Nombrar otra no compila.
//   - No hay delete ni upsert: el tipo que regresa `tabla()` no los tiene.
//   - Toda escritura pide la fila de vuelta; 0 filas es un error "sin efecto".
//
// Las listas crecen con cada fase, cuando la pantalla que las usa existe.
// ═══════════════════════════════════════════════════════════════════════════

/** Tablas de consola que la app escribe (insert y update; nunca delete). */
export type TablaConsola = 'rutina_instancias' | 'actividades' | 'responsables';

/**
 * Tablas que la app solo lee: catálogos del estándar, el directorio (en v1 las
 * altas las hace Axel) y lo que todavía no tiene pantalla que lo escriba.
 */
export type TablaLectura =
  | 'consola_usuarios'
  | 'rutina_catalogo'
  | 'escalamientos'
  // Propuestas de Claude: la base rechaza escrituras directas; solo cambian por las funciones de abajo.
  | 'propuestas_claude'
  | 'propuestas_corridas'
  // Reglas de la rutina por CSA: solo cambian con consolas_config_guardar (directores).
  | 'rutina_config'
  // Altas, retiros y reactivaciones del catálogo: solo cambian con consolas_catalogo_* (directores).
  | 'rutina_catalogo_cambios'
  // CSAs de las instancias que no son para todos: solo cambian con consolas_catalogo_agregar / _alcance.
  | 'rutina_catalogo_csas'
  // Lista madre de proyectos: solo id y Nombre, para nombrar los proyectos de una reunión agrupada.
  | 'Proyectos';

/** Funciones de la base que la app puede llamar. */
export type FuncionConsola =
  | 'consolas_semana_actual'
  // Mini-sesiones (instancias por evento): las crea el CSA en la semana en curso.
  | 'consolas_crear_por_evento'
  | 'consolas_mis_proyectos'
  | 'consolas_editar_propuesta'
  | 'consolas_evidencia_de_nota'
  | 'consolas_aceptar_propuesta'
  | 'consolas_descartar_propuesta'
  // Estadísticas del director (solo directores; la base lo revisa).
  | 'consolas_estadisticas'
  // Configuración de la rutina (solo directores; la base lo revisa).
  | 'consolas_config_cartera'
  | 'consolas_config_plan'
  | 'consolas_config_guardar'
  | 'consolas_config_quitar_de_csa'
  | 'consolas_config_devolver_a_csa'
  // Catálogo de la rutina: agregar, retirar, reactivar y eliminar (retiradas) instancias,
  // y cambiar para qué CSA son (solo directores).
  | 'consolas_catalogo_agregar'
  | 'consolas_catalogo_retirar'
  | 'consolas_catalogo_reactivar'
  | 'consolas_catalogo_alcance'
  | 'consolas_catalogo_eliminar';

type Esquema = Database['public'];

/** El query builder sin `delete` ni `upsert`. */
export type SinBorrar<Q> = Omit<Q, 'delete' | 'upsert'>;

/** El query builder con solo `select`. */
export type SoloLectura<Q> = Pick<Q, Extract<keyof Q, 'select'>>;

function sinBorrar<Q extends object>(consulta: Q): SinBorrar<Q> {
  return consulta;
}

function soloLectura<Q extends object>(consulta: Q): SoloLectura<Q> {
  return consulta;
}

@Injectable({ providedIn: 'root' })
export class ClienteConsolaService {
  private readonly db = inject(SupabaseService).db as unknown as SupabaseClient<Database>;

  /** Consulta sobre una tabla de consola: select, insert y update. */
  tabla<T extends TablaConsola>(nombre: T) {
    return sinBorrar(this.db.from(nombre));
  }

  /** Consulta de solo lectura (select). */
  lectura<T extends TablaConsola | TablaLectura>(nombre: T) {
    return soloLectura(this.db.from(nombre));
  }

  /** Llamada a una función de la lista blanca. */
  funcion<F extends FuncionConsola>(nombre: F, args?: Esquema['Functions'][F]['Args']) {
    return this.db.rpc(nombre, args);
  }
}

// ─── Helpers de respuesta ──────────────────────────────────────────────────

interface RespuestaBase {
  data: unknown;
  error: unknown;
}

/** El tipo de `data` cuando la respuesta no trae error. */
export type DatosDe<R> = Extract<R, { error: null }> extends { data: infer D } ? D : never;

async function resolver<R extends RespuestaBase>(consulta: PromiseLike<R>): Promise<Resultado<DatosDe<R>>> {
  try {
    const respuesta = await consulta;
    if (respuesta.error) return fallo(traducirError(respuesta.error));
    return exito(respuesta.data as DatosDe<R>);
  } catch (e) {
    return fallo(traducirError(e));
  }
}

/** Lectura: traduce el error y regresa los datos tal cual. */
export function leer<R extends RespuestaBase>(consulta: PromiseLike<R>): Promise<Resultado<DatosDe<R>>> {
  return resolver(consulta);
}

/** Conteo con `select('id', { count: 'exact', head: true })`: regresa solo el número. */
export async function contar(
  consulta: PromiseLike<{ count: number | null; error: unknown }>,
): Promise<Resultado<number>> {
  try {
    const respuesta = await consulta;
    if (respuesta.error) return fallo(traducirError(respuesta.error));
    return exito(respuesta.count ?? 0);
  } catch (e) {
    return fallo(traducirError(e));
  }
}

/**
 * Escritura de una fila. La consulta debe terminar en
 * `.select(COLUMNAS).maybeSingle()` (o `.single()`): si la base no regresa la
 * fila, RLS la filtró sin avisar y se reporta "sin efecto".
 */
export async function escribirUna<R extends RespuestaBase>(
  consulta: PromiseLike<R>,
): Promise<Resultado<NonNullable<DatosDe<R>>>> {
  const r = await resolver(consulta);
  if (!r.ok) return r;
  if (r.datos === null || r.datos === undefined) return fallo(errorSinEfecto());
  return exito(r.datos as NonNullable<DatosDe<R>>);
}

/**
 * Escritura de varias filas en una sola petición (una sola transacción).
 * Si regresan menos filas de las esperadas, se reporta "sin efecto".
 */
export async function escribirVarias<R extends RespuestaBase>(
  consulta: PromiseLike<R>,
  esperadas: number,
): Promise<Resultado<DatosDe<R>>> {
  const r = await resolver(consulta);
  if (!r.ok) return r;
  if (!Array.isArray(r.datos) || r.datos.length !== esperadas) return fallo(errorSinEfecto());
  return r;
}
