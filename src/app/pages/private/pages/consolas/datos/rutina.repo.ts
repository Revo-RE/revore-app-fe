import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, escribirUna, leer } from './cliente-consola.service';
import type { Cambios, Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

// Rutina: `rutina_instancias` (la genera la base cada lunes) y su catálogo.
// La app solo actualiza instancias: hecha, saltada y casillas de la rutina diaria.
// El sellado, el candado y el motivo de salto los vigila la base.

// Un solo literal (no concatenado): supabase-js infiere el tipo de la fila desde este texto.
const COLUMNAS_INSTANCIA =
  'id, catalogo_id, semana, csa_nombre, cliente_nombre, proyecto_id, proyecto_nombre, contraparte_nombre, fecha_objetivo, estatus, dias, evidencia_url, sin_hallazgos, justificacion, motivo_salto, hecha_en';

export type InstanciaRutina = Pick<
  Fila<'rutina_instancias'>,
  | 'id'
  | 'catalogo_id'
  | 'semana'
  | 'csa_nombre'
  | 'cliente_nombre'
  | 'proyecto_id'
  | 'proyecto_nombre'
  | 'contraparte_nombre'
  | 'fecha_objetivo'
  | 'estatus'
  | 'dias'
  | 'evidencia_url'
  | 'sin_hallazgos'
  | 'justificacion'
  | 'motivo_salto'
  | 'hecha_en'
>;

const COLUMNAS_CATALOGO = 'id, clave, nombre, cadencia, unidad, dia_sugerido, requiere_evidencia, orden, notas';

export type CatalogoRutina = Pick<
  Fila<'rutina_catalogo'>,
  'id' | 'clave' | 'nombre' | 'cadencia' | 'unidad' | 'dia_sugerido' | 'requiere_evidencia' | 'orden' | 'notas'
>;

/** Un proyecto que lleva el CSA, tal como aparece en su rutina (nombres de la lista madre). */
export interface ProyectoDelCsa {
  proyectoId: string;
  proyectoNombre: string;
  clienteNombre: string | null;
}

/** Cómo se cierra una instancia como hecha. */
export interface CierreHecha {
  /** Liga al reporte o la minuta. Obligatoria salvo con "sin hallazgos". */
  evidenciaUrl?: string;
  sinHallazgos: boolean;
  /** Obligatoria con "sin hallazgos". */
  justificacion?: string;
}

@Injectable({ providedIn: 'root' })
export class RutinaRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /** El catálogo completo (es chico); la pantalla lo cruza por `catalogo_id`. */
  catalogo(): Promise<Resultado<CatalogoRutina[]>> {
    return leer(this.cliente.lectura('rutina_catalogo').select(COLUMNAS_CATALOGO).order('orden'));
  }

  instanciasDeSemana(semana: string, csaNombre: string): Promise<Resultado<InstanciaRutina[]>> {
    return leer(
      this.cliente
        .lectura('rutina_instancias')
        .select(COLUMNAS_INSTANCIA)
        .eq('semana', semana)
        .eq('csa_nombre', csaNombre),
    );
  }

  /** Instancias por id (p. ej. las que referencia una propuesta de otra semana). */
  async instanciasPorIds(ids: string[]): Promise<Resultado<InstanciaRutina[]>> {
    if (!ids.length) return exito([]);
    return leer(this.cliente.lectura('rutina_instancias').select(COLUMNAS_INSTANCIA).in('id', ids));
  }

  /**
   * Marca hecha. Solo manda los campos que trae el cierre: no borra una
   * evidencia o justificación que ya estuviera guardada.
   */
  marcarHecha(id: string, cierre: CierreHecha): Promise<Resultado<InstanciaRutina>> {
    const cambios: Cambios<'rutina_instancias'> = {
      estatus: 'hecha',
      sin_hallazgos: cierre.sinHallazgos,
      hecha_en: new Date().toISOString(),
    };
    if (cierre.evidenciaUrl) cambios.evidencia_url = cierre.evidenciaUrl;
    if (cierre.sinHallazgos) cambios.justificacion = cierre.justificacion ?? null;
    return this.actualizar(id, cambios);
  }

  /**
   * Hecha → pendiente. La base solo lo permite en la semana en curso y limpia
   * `hecha_en` sola. La evidencia y la justificación se conservan.
   */
  reabrir(id: string): Promise<Resultado<InstanciaRutina>> {
    return this.actualizar(id, { estatus: 'pendiente' });
  }

  /**
   * Los proyectos del CSA según sus filas de rutina de esa semana, sin repetir.
   * Es la única fuente de proyectos para las actividades: nunca texto libre.
   */
  async proyectosDeSemana(semana: string, csaNombre: string): Promise<Resultado<ProyectoDelCsa[]>> {
    const r = await leer(
      this.cliente
        .lectura('rutina_instancias')
        .select('proyecto_id, proyecto_nombre, cliente_nombre')
        .eq('semana', semana)
        .eq('csa_nombre', csaNombre)
        .not('proyecto_id', 'is', null),
    );
    if (!r.ok) return r;
    const porId = new Map<string, ProyectoDelCsa>();
    for (const f of r.datos) {
      if (!f.proyecto_id || !f.proyecto_nombre || porId.has(f.proyecto_id)) continue;
      porId.set(f.proyecto_id, {
        proyectoId: f.proyecto_id,
        proyectoNombre: f.proyecto_nombre,
        clienteNombre: f.cliente_nombre,
      });
    }
    const lista = [...porId.values()].sort(
      (a, b) =>
        (a.clienteNombre ?? '').localeCompare(b.clienteNombre ?? '') || a.proyectoNombre.localeCompare(b.proyectoNombre),
    );
    return exito(lista);
  }

  saltar(id: string, motivo: string): Promise<Resultado<InstanciaRutina>> {
    return this.actualizar(id, { estatus: 'saltada', motivo_salto: motivo });
  }

  /** Casillas L–V de la rutina diaria. */
  marcarDias(id: string, dias: Record<string, boolean>): Promise<Resultado<InstanciaRutina>> {
    return this.actualizar(id, { dias });
  }

  private actualizar(id: string, cambios: Cambios<'rutina_instancias'>): Promise<Resultado<InstanciaRutina>> {
    return escribirUna(
      this.cliente.tabla('rutina_instancias').update(cambios).eq('id', id).select(COLUMNAS_INSTANCIA).maybeSingle(),
    );
  }
}
