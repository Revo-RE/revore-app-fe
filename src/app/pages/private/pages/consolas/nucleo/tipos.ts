import type { Database } from './supabase.types';

type Tablas = Database['public']['Tables'];

/** Filas tal como las genera Supabase. Las pantallas usan estos tipos, no modelos escritos a mano. */
export type Fila<T extends keyof Tablas> = Tablas[T]['Row'];
export type Alta<T extends keyof Tablas> = Tablas[T]['Insert'];
export type Cambios<T extends keyof Tablas> = Tablas[T]['Update'];

/** Roles de `consola_usuarios` (CHECK de la tabla). */
export const ROLES_CONSOLA = ['director', 'csa', 'cliente'] as const;
export type RolConsola = (typeof ROLES_CONSOLA)[number];

export function esRolConsola(valor: unknown): valor is RolConsola {
  return typeof valor === 'string' && (ROLES_CONSOLA as readonly string[]).includes(valor);
}

/** Columnas de la fila propia que guarda la sesión de la consola. */
export const COLUMNAS_PERFIL = 'id, correo, nombre, rol, csa_nombre, activo' as const;

/**
 * La fila propia de `consola_usuarios`, con `rol` ya validado.
 * La base guarda `rol` como texto con CHECK; aquí se angosta a la unión.
 */
export type PerfilConsola = Omit<
  Pick<Fila<'consola_usuarios'>, 'id' | 'correo' | 'nombre' | 'rol' | 'csa_nombre' | 'activo'>,
  'rol'
> & { rol: RolConsola };

/**
 * El CSA de prueba. Las pruebas en producción se hacen solo con este CSA;
 * nunca se crean ni se modifican filas de los CSAs reales al probar.
 */
export const CSA_PRUEBA = 'PRUEBA';

/** Prefijo obligatorio en el título de las actividades de prueba (fase 2). */
export const PREFIJO_PRUEBA = '[PRUEBA]';

export const ETIQUETA_ROL: Record<RolConsola, string> = {
  director: 'Director',
  csa: 'CSA',
  cliente: 'Cliente',
};
