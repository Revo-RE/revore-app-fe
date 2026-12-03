import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, contar, escribirUna, leer } from './cliente-consola.service';
import type { Alta, Cambios, Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

// Actividades: una sola lista, tres orígenes (rutina, checklist, junta/análisis/manual).
// La app crea actividades de rutina (derivadas) y manuales, y actualiza estatus,
// fecha, responsable, cliente/proyecto, evidencia y detalle. No borra ni cancela
// (decisión 8).

// Un solo literal: supabase-js infiere el tipo, incluida la persona responsable y
// el proyecto de la instancia de rutina de la que salió (si salió de una).
const COLUMNAS_ACTIVIDAD =
  'id, titulo, detalle, proyecto_id, proyecto_nombre, cliente_nombre, csa_nombre, responsable_id, responsable_rol, origen, instancia_id, bloque, vence, metrica_exito, metrica_canonica, verificacion, estatus, evidencia_url, actualizado_en, responsable:responsables(nombre, tipo, organizacion), instancia:rutina_instancias(proyecto_id, proyecto_nombre, proyecto_ids)';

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
> & {
  responsable: Pick<Fila<'responsables'>, 'nombre' | 'tipo' | 'organizacion'> | null;
  instancia: Pick<Fila<'rutina_instancias'>, 'proyecto_id' | 'proyecto_nombre' | 'proyecto_ids'> | null;
};

export const ESTATUS_ABIERTOS = ['pendiente', 'en_proceso'] as const;

/** Valor de filtro para "sin persona" o "sin proyecto" (columna nula). */
export const SIN_VALOR = 'sin';

/** Filtros que se aplican en la base (rol, persona, proyecto y solo vencidos). */
export interface FiltrosActividades {
  rol: string | null;
  /** id de `responsables`, o SIN_VALOR. */
  persona: string | null;
  /** `proyecto_id`, o SIN_VALOR. */
  proyecto: string | null;
  soloVencidos: boolean;
  /** Fecha de hoy en México ('YYYY-MM-DD'), para "vence < hoy". */
  hoy: string;
}

/** Lo mínimo para armar las opciones de los filtros Persona y Proyecto. */
const COLUMNAS_OPCIONES = 'proyecto_id, proyecto_nombre, responsable_id, responsable:responsables(nombre, organizacion)';

export type FilaOpciones = Pick<Fila<'actividades'>, 'proyecto_id' | 'proyecto_nombre' | 'responsable_id'> & {
  responsable: Pick<Fila<'responsables'>, 'nombre' | 'organizacion'> | null;
};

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

/** Lo que se puede cambiar de una actividad existente. Cliente y proyecto van siempre juntos. */
export type CambiosActividad = Pick<
  Cambios<'actividades'>,
  | 'estatus'
  | 'vence'
  | 'responsable_id'
  | 'responsable_rol'
  | 'evidencia_url'
  | 'detalle'
  | 'cliente_nombre'
  | 'proyecto_id'
  | 'proyecto_nombre'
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

  /** Abiertas del CSA (pendientes y en proceso). Rol, persona y proyecto se filtran en pantalla. */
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

  /** Cerradas del CSA en los estados pedidos, con filtros, de la más reciente a la más vieja, por páginas. */
  cerradasDeCsa(
    csaNombre: string,
    estados: string[],
    f: FiltrosActividades,
    desde: number,
    cuantas: number,
  ): Promise<Resultado<Actividad[]>> {
    let q = this.cliente
      .lectura('actividades')
      .select(COLUMNAS_ACTIVIDAD)
      .eq('csa_nombre', csaNombre)
      .in('estatus', estados);
    if (f.rol) q = q.eq('responsable_rol', f.rol);
    if (f.persona === SIN_VALOR) q = q.is('responsable_id', null);
    else if (f.persona) q = q.eq('responsable_id', f.persona);
    if (f.proyecto === SIN_VALOR) q = q.is('proyecto_id', null);
    else if (f.proyecto) q = q.eq('proyecto_id', f.proyecto);
    if (f.soloVencidos) q = q.lt('vence', f.hoy);
    return leer(q.order('actualizado_en', { ascending: false }).range(desde, desde + cuantas - 1));
  }

  /** Cumplidas del CSA con rol, persona y proyecto (la tarjeta "Cumplidos"; no usa estado ni vencidos). */
  contarCumplidas(csaNombre: string, f: Omit<FiltrosActividades, 'soloVencidos' | 'hoy'>): Promise<Resultado<number>> {
    let q = this.cliente
      .lectura('actividades')
      .select('id', { count: 'exact', head: true })
      .eq('csa_nombre', csaNombre)
      .eq('estatus', 'cumplida');
    if (f.rol) q = q.eq('responsable_rol', f.rol);
    if (f.persona === SIN_VALOR) q = q.is('responsable_id', null);
    else if (f.persona) q = q.eq('responsable_id', f.persona);
    if (f.proyecto === SIN_VALOR) q = q.is('proyecto_id', null);
    else if (f.proyecto) q = q.eq('proyecto_id', f.proyecto);
    return contar(q);
  }

  /** Consulta ligera para las opciones de Persona y Proyecto: solo valores que existen en sus actividades. */
  opcionesDeCsa(csaNombre: string): Promise<Resultado<FilaOpciones[]>> {
    return leer(
      this.cliente.lectura('actividades').select(COLUMNAS_OPCIONES).eq('csa_nombre', csaNombre).limit(5000),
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
