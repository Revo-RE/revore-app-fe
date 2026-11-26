import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import type { Fila } from '../nucleo/tipos';
import type { Resultado } from '../nucleo/resultado';

// Escalamientos. En la fase 1 solo se leen los vivos de un CSA, para el aviso
// de la rutina. Agendar y resolver llega con la pantalla del director (fase 5).

const COLUMNAS_ESCALAMIENTO = 'id, proyecto_nombre, cliente_nombre, metrica, descripcion, estatus, semanas_en_rojo';

export type EscalamientoVivo = Pick<
  Fila<'escalamientos'>,
  'id' | 'proyecto_nombre' | 'cliente_nombre' | 'metrica' | 'descripcion' | 'estatus' | 'semanas_en_rojo'
>;

@Injectable({ providedIn: 'root' })
export class EscalamientosRepo {
  private readonly cliente = inject(ClienteConsolaService);

  vivosDeCsa(csaNombre: string): Promise<Resultado<EscalamientoVivo[]>> {
    return leer(
      this.cliente
        .lectura('escalamientos')
        .select(COLUMNAS_ESCALAMIENTO)
        .eq('csa_nombre', csaNombre)
        .in('estatus', ['abierto', 'en_sesion'])
        .order('creado_en', { ascending: false }),
    );
  }
}
