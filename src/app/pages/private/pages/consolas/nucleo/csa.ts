import { CSA_PRUEBA, type PerfilConsola } from './tipos';

/** Los CSAs que ve el director: sin el CSA de prueba, salvo que lo pida. */
export function csasVisibles(todos: string[], incluirPrueba: boolean): string[] {
  return incluirPrueba ? todos : todos.filter(n => n !== CSA_PRUEBA);
}

/**
 * El CSA cuya información se muestra: el propio para un CSA; para el director,
 * el pedido en `?csa=` si existe, o el primero de la lista visible.
 */
export function resolverCsa(
  perfil: PerfilConsola | null,
  pedido: string | null,
  todos: string[],
  visibles: string[],
): string | null {
  if (!perfil) return null;
  if (perfil.rol === 'csa') return perfil.csa_nombre;
  if (pedido && todos.includes(pedido)) return pedido;
  return visibles[0] ?? null;
}

/** Solo el CSA dueño escribe en su consola. El director mira en solo lectura. */
export function esDueno(perfil: PerfilConsola | null, csaNombre: string | null): boolean {
  return !!perfil && perfil.rol === 'csa' && !!csaNombre && perfil.csa_nombre === csaNombre;
}
