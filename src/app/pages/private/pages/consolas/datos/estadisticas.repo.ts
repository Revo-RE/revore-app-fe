import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import type { Database } from '../nucleo/supabase.types';
import type { Resultado } from '../nucleo/resultado';

// Estadísticas del director: salen solas de las mismas filas que llenan los CSAs.
// La única fuente es la función consolas_estadisticas (solo directores): una fila
// por CSA y semana, de las 4 semanas que terminan en la pedida. Los cálculos
// (hechas, a tiempo, vencidos sin gestión) los hace la base.

export type FilaEstadistica = Database['public']['Functions']['consolas_estadisticas']['Returns'][number];

@Injectable({ providedIn: 'root' })
export class EstadisticasRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /**
   * Las 4 semanas que terminan en `semana` (sin semana: la semana en curso).
   * Vienen ordenadas: CSAs reales por nombre, PRUEBA al final, semanas de la más vieja a la más nueva.
   */
  cuatroSemanas(semana?: string): Promise<Resultado<FilaEstadistica[]>> {
    return leer(this.cliente.funcion('consolas_estadisticas', semana ? { p_semana: semana } : {}));
  }
}
