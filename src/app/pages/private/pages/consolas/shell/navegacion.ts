import { RUTA_CONSOLAS } from '../nucleo/rutas';
import type { RolConsola } from '../nucleo/tipos';

export interface ItemNav {
  etiqueta: string;
  ruta: string;
  roles: readonly RolConsola[];
  exacto?: boolean;
}

/**
 * Pestañas de la consola, en el orden del mockup. Cada fase agrega las suyas.
 * La barra solo se muestra cuando hay más de una pestaña.
 */
export const NAV_CONSOLA: readonly ItemNav[] = [
  { etiqueta: 'Inicio', ruta: RUTA_CONSOLAS, roles: ['csa', 'director'], exacto: true },
];
