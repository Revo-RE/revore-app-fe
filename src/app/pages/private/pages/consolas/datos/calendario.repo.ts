import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import { esSemanaValida } from '../nucleo/semana';
import { exito, fallo, type Resultado } from '../nucleo/resultado';

@Injectable({ providedIn: 'root' })
export class CalendarioRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /** La semana en curso según la base ('2026-S48'). La app no la calcula. */
  async semanaActual(): Promise<Resultado<string>> {
    const r = await leer(this.cliente.funcion('consolas_semana_actual'));
    if (!r.ok) return r;
    const semana = typeof r.datos === 'string' ? r.datos.trim() : '';
    if (!esSemanaValida(semana)) {
      return fallo({
        tipo: 'desconocido',
        titulo: 'Semana no disponible',
        mensaje: 'La base regresó una semana con un formato que la consola no reconoce.',
        detalleTecnico: `consolas_semana_actual → ${JSON.stringify(r.datos)}`,
      });
    }
    return exito(semana);
  }
}
