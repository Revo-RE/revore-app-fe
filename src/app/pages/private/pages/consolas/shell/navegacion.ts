import { RUTA_CONSOLAS } from '../nucleo/rutas';
import type { RolConsola } from '../nucleo/tipos';

export interface ItemNav {
  etiqueta: string;
  ruta: string;
  roles: readonly RolConsola[];
  exacto?: boolean;
  /** Muestra un contador junto a la etiqueta. */
  contador?: 'propuestas';
}

/** Pestañas de la consola. Cada fase agrega las suyas. */
export const NAV_CONSOLA: readonly ItemNav[] = [
  { etiqueta: 'Propuestas', ruta: `${RUTA_CONSOLAS}/csa/propuestas`, roles: ['csa', 'director'], contador: 'propuestas' },
  { etiqueta: 'Compromisos', ruta: `${RUTA_CONSOLAS}/csa/compromisos`, roles: ['csa', 'director'] },
  { etiqueta: 'Rutina', ruta: `${RUTA_CONSOLAS}/csa/rutina`, roles: ['csa', 'director'] },
  { etiqueta: 'Estadísticas', ruta: `${RUTA_CONSOLAS}/director/estadisticas`, roles: ['director'] },
  { etiqueta: 'Configuración', ruta: `${RUTA_CONSOLAS}/director/configuracion`, roles: ['director'] },
];
