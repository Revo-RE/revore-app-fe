import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, escribirUna, leer } from './cliente-consola.service';
import type { Alta, Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';
import type { InstanciaRutina } from './rutina.repo';

// Actividades. En la fase 1 solo las derivadas de una instancia de rutina
// (origen 'rutina'). La pantalla de Compromisos (fase 2) amplía este repo.

const COLUMNAS_DERIVADA = 'id, instancia_id, titulo, metrica_exito, responsable_rol, vence, estatus';

export type ActividadDerivada = Pick<
  Fila<'actividades'>,
  'id' | 'instancia_id' | 'titulo' | 'metrica_exito' | 'responsable_rol' | 'vence' | 'estatus'
>;

/** Los cuatro elementos de un compromiso. En la fase 1 el responsable es un rol. */
export interface NuevaDerivada {
  titulo: string;
  metricaExito: string;
  responsableRol: string;
  vence: string;
}

@Injectable({ providedIn: 'root' })
export class ActividadesRepo {
  private readonly cliente = inject(ClienteConsolaService);

  async derivadasDe(instanciaIds: string[]): Promise<Resultado<ActividadDerivada[]>> {
    if (!instanciaIds.length) return exito([]);
    return leer(
      this.cliente
        .lectura('actividades')
        .select(COLUMNAS_DERIVADA)
        .in('instancia_id', instanciaIds)
        .order('creado_en'),
    );
  }

  /**
   * Crea la actividad que sale de una instancia. Hereda el CSA, el cliente y el
   * proyecto de la instancia (en las filas de cartera, cliente y proyecto van vacíos).
   */
  crearDerivada(
    instancia: InstanciaRutina,
    datos: NuevaDerivada,
    creadoPor: string,
  ): Promise<Resultado<ActividadDerivada>> {
    const fila: Alta<'actividades'> = {
      titulo: datos.titulo,
      metrica_exito: datos.metricaExito,
      responsable_rol: datos.responsableRol,
      vence: datos.vence,
      origen: 'rutina',
      instancia_id: instancia.id,
      csa_nombre: instancia.csa_nombre,
      cliente_nombre: instancia.cliente_nombre,
      proyecto_id: instancia.proyecto_id,
      proyecto_nombre: instancia.proyecto_nombre,
      creado_por: creadoPor,
    };
    return escribirUna(this.cliente.tabla('actividades').insert(fila).select(COLUMNAS_DERIVADA).maybeSingle());
  }
}
