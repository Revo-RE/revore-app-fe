import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, escribirUna, leer } from './cliente-consola.service';
import type { Cambios, Fila } from '../nucleo/tipos';
import type { Resultado } from '../nucleo/resultado';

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
