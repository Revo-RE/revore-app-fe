import { inject } from '@angular/core';
import { Router, type CanActivateChildFn, type CanActivateFn } from '@angular/router';
import { SesionConsolaService } from './sesion-consola.service';
import type { RolConsola } from './tipos';
import { RUTA_CONSOLAS, RUTA_SIN_ACCESO } from './rutas';

// Los dos guards son de experiencia de uso: deciden qué pantalla se muestra.
// La autorización real la hacen RLS y los triggers en la base.

/**
 * Exige sesión de Supabase y una fila activa en `consola_usuarios`.
 * Va como `canActivateChild` en el padre, así se revisa en cada navegación
 * (el perfil queda en caché, así que solo la primera consulta la base).
 */
export const consolaSesionGuard: CanActivateChildFn = async () => {
  const sesion = inject(SesionConsolaService);
  const router = inject(Router);
  const estado = await sesion.cargar();
  if (estado.tipo === 'ok') return true;
  return router.createUrlTree([RUTA_SIN_ACCESO], { queryParams: { motivo: estado.tipo } });
};

/** Deja pasar solo a los roles indicados; a los demás los manda al inicio de la consola. */
export function consolaRolGuard(...roles: RolConsola[]): CanActivateFn {
  return () => {
    const perfil = inject(SesionConsolaService).perfil();
    if (perfil && roles.includes(perfil.rol)) return true;
    return inject(Router).createUrlTree([RUTA_CONSOLAS]);
  };
}
