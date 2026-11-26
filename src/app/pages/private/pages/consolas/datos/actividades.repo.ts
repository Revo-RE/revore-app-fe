import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, escribirUna, leer } from './cliente-consola.service';
import type { Alta, Cambios, Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

// Actividades: una sola lista, tres orígenes (rutina, checklist, junta/análisis/manual).
// La app crea actividades de rutina (derivadas) y manuales, y actualiza estatus,
// fecha, responsable, evidencia y detalle. No borra ni cancela (decisión 8).

// Un solo literal: supabase-js infiere el tipo, incluida la persona responsable.
const COLUMNAS_ACTIVIDAD =
  'id, titulo, detalle, proyecto_id, proyecto_nombre, cliente_nombre, csa_nombre, responsable_id, responsable_rol, origen, instancia_id, bloque, vence, metrica_exito, metrica_canonica, verificacion, estatus, evidencia_url, actualizado_en, responsable:responsables(nombre, tipo, organizacion)';

export type Actividad = Pick<
  Fila<'actividades'>,
  | 'id'
  | 'titulo'
  | 'detalle'
  | 'proyecto_id'
  | 'proyecto_nombre'
  | 'cliente_nombre'
  | 'csa_nombre'
  | 'responsable_id'
  | 'responsable_rol'
  | 'origen'
  | 'instancia_id'
  | 'bloque'
  | 'vence'
  | 'metrica_exito'
  | 'metrica_canonica'
  | 'verificacion'
  | 'estatus'
  | 'evidencia_url'
  | 'actualizado_en'
> & { responsable: Pick<Fila<'responsables'>, 'nombre' | 'tipo' | 'organizacion'> | null };

export const ESTATUS_ABIERTOS = ['pendiente', 'en_proceso'] as const;
export const ESTATUS_CERRADOS = ['cumplida', 'no_cumplida', 'cancelada'] as const;

/** Lo que se captura al crear una actividad. */
export interface NuevaActividad {
  titulo: string;
  metricaExito: string;
  responsableRol: string;
  responsableId: string | null;
  vence: string;
  detalle: string | null;
  origen: 'rutina' | 'manual';
  instanciaId: string | null;
  csaNombre: string;
  clienteNombre: string | null;
  proyectoId: string | null;
  proyectoNombre: string | null;
}

/** Lo que se puede cambiar de una actividad existente. */
export type CambiosActividad = Pick<
  Cambios<'actividades'>,
  'estatus' | 'vence' | 'responsable_id' | 'responsable_rol' | 'evidencia_url' | 'detalle'
>;

@Injectable({ providedIn: 'root' })
export class ActividadesRepo {
  private readonly cliente = inject(ClienteConsolaService);

  async derivadasDe(instanciaIds: string[]): Promise<Resultado<Actividad[]>> {
    if (!instanciaIds.length) return exito([]);
    return leer(
      this.cliente
        .lectura('actividades')
        .select(COLUMNAS_ACTIVIDAD)
        .in('instancia_id', instanciaIds)
        .order('creado_en'),
    );
  }

  /** Abiertas del CSA (pendientes y en proceso), las más urgentes primero. */
  abiertasDeCsa(csaNombre: string): Promise<Resultado<Actividad[]>> {
    return leer(
      this.cliente
        .lectura('actividades')
        .select(COLUMNAS_ACTIVIDAD)
        .eq('csa_nombre', csaNombre)
        .in('estatus', [...ESTATUS_ABIERTOS])
        .order('vence', { ascending: true, nullsFirst: false })
        .order('creado_en'),
    );
  }

  /** Cerradas del CSA, de la más reciente a la más vieja, por páginas. */
  cerradasDeCsa(csaNombre: string, desde: number, cuantas: number): Promise<Resultado<Actividad[]>> {
    return leer(
      this.cliente
        .lectura('actividades')
        .select(COLUMNAS_ACTIVIDAD)
        .eq('csa_nombre', csaNombre)
        .in('estatus', [...ESTATUS_CERRADOS])
        .order('actualizado_en', { ascending: false })
        .range(desde, desde + cuantas - 1),
    );
  }

  crear(datos: NuevaActividad, creadoPor: string): Promise<Resultado<Actividad>> {
    const fila: Alta<'actividades'> = {
      titulo: datos.titulo,
      metrica_exito: datos.metricaExito,
      responsable_rol: datos.responsableRol,
      responsable_id: datos.responsableId,
      vence: datos.vence,
      detalle: datos.detalle,
      origen: datos.origen,
      instancia_id: datos.instanciaId,
      csa_nombre: datos.csaNombre,
      cliente_nombre: datos.clienteNombre,
      proyecto_id: datos.proyectoId,
      proyecto_nombre: datos.proyectoNombre,
      creado_por: creadoPor,
    };
    return escribirUna(this.cliente.tabla('actividades').insert(fila).select(COLUMNAS_ACTIVIDAD).maybeSingle());
  }

  actualizar(id: string, cambios: CambiosActividad): Promise<Resultado<Actividad>> {
    return escribirUna(
      this.cliente.tabla('actividades').update(cambios).eq('id', id).select(COLUMNAS_ACTIVIDAD).maybeSingle(),
    );
  }
}
