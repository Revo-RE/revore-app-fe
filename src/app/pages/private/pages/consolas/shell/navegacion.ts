import { RUTA_CONSOLAS } from '../nucleo/rutas';
import type { RolConsola } from '../nucleo/tipos';

export interface ItemNav {
  etiqueta: string;
  ruta: string;
  roles: readonly RolConsola[];
  exacto?: boolean;
}

/** Pestañas de la consola, en el orden del mockup. Cada fase agrega las suyas. */
export const NAV_CONSOLA: readonly ItemNav[] = [
  { etiqueta: 'Compromisos', ruta: `${RUTA_CONSOLAS}/csa/compromisos`, roles: ['csa', 'director'] },
  { etiqueta: 'Rutina', ruta: `${RUTA_CONSOLAS}/csa/rutina`, roles: ['csa', 'director'] },
];
