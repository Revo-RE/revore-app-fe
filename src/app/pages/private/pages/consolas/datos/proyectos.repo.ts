import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import { exito, type Resultado } from '../nucleo/resultado';

// Nombres de proyectos de la lista madre (`Proyectos`), por id. Sirven para
// nombrar los proyectos que cubre una reunión agrupada de la rutina
// (`rutina_instancias.proyecto_ids`), cuyo `proyecto_nombre` es el nombre de la
// reunión. Solo se leen `id` y `Nombre`; nada más de la tabla.

@Injectable({ providedIn: 'root' })
export class ProyectosRepo {
  private readonly cliente = inject(ClienteConsolaService);
  /** Los nombres no cambian durante la sesión: se piden una vez. */
  private readonly cache = new Map<string, string>();

  /**
   * Nombre de cada id pedido que la base regresó. Los que RLS no deja ver
   * simplemente no vienen; la pantalla cae al conteo ("4 proyectos").
   */
  async nombres(ids: Iterable<string>): Promise<Resultado<ReadonlyMap<string, string>>> {
    const pedidos = [...new Set(ids)];
    const faltan = pedidos.filter(id => !this.cache.has(id));
    if (faltan.length) {
      const r = await leer(this.cliente.lectura('Proyectos').select('id, Nombre').in('id', faltan));
      if (!r.ok) return r;
      for (const p of r.datos) this.cache.set(p.id, p.Nombre);
    }
    const mapa = new Map<string, string>();
    for (const id of pedidos) {
      const nombre = this.cache.get(id);
      if (nombre) mapa.set(id, nombre);
    }
    return exito(mapa);
  }
}
