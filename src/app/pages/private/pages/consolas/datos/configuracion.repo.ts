import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import type { Database, Json } from '../nucleo/supabase.types';
import type { Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';
import { textoDe } from './catalogo.repo';

// Configuración de la rutina (pestaña del director). Qué reuniones genera el
// sistema cada lunes para cada CSA: agrupar proyectos en una sola reunión,
// cambiar la cadencia o dejar de generar una.
//
// Todo pasa por estas funciones, solo para directores (la base lo revisa y
// rechaza al conector de Claude con hint 'sin_acceso'):
//   - consolas_config_cartera: clientes y proyectos del CSA.
//   - consolas_config_plan: lo que se generaría una semana (sin semana: la próxima),
//     con `quitada_del_csa` si la instancia se le quitó al CSA.
//   - consolas_config_guardar: las reglas de un elemento para un cliente (o para
//     el CSA, en los de cartera). Reemplaza las anteriores; [] = volver al estándar.
//   - consolas_config_quitar_de_csa / consolas_config_devolver_a_csa: quitarle una
//     instancia a un CSA, o devolvérsela. Sus reglas por cliente se quedan guardadas.
// `rutina_config` (las reglas, vigentes y reemplazadas) solo se lee.
// Los cambios aplican desde la próxima semana; la semana en curso no cambia.

type Funciones = Database['public']['Functions'];
type PlanCrudo = Funciones['consolas_config_plan']['Returns'][number];

/**
 * Una fila del plan: una reunión que el sistema generaría esa semana (o que no
 * genera, con `se_genera = false`). El tipo generado marca todo como no nulo;
 * aquí van nulas las columnas que la base deja vacías (estándar, cartera, cliente).
 */
export type FilaPlan = Omit<
  PlanCrudo,
  | 'desarrollador_id'
  | 'cliente_nombre'
  | 'proyecto_id'
  | 'etiqueta'
  | 'proyecto_ids'
  | 'proyecto_nombres'
  | 'config_id'
  | 'cadencia'
  | 'dia_sugerido'
  | 'configurado_por'
  | 'configurado_en'
  | 'motivo'
  | 'desde_semana'
> & {
  desarrollador_id: string | null;
  cliente_nombre: string | null;
  proyecto_id: string | null;
  etiqueta: string | null;
  proyecto_ids: string[] | null;
  proyecto_nombres: string[] | null;
  config_id: string | null;
  cadencia: string | null;
  dia_sugerido: string | null;
  configurado_por: string | null;
  configurado_en: string | null;
  motivo: string | null;
  desde_semana: string | null;
};

/** Un proyecto de la cartera del CSA (lo que regresa consolas_config_cartera). */
export type ProyectoCartera = Funciones['consolas_config_cartera']['Returns'][number];

const COLUMNAS_REGLA =
  'id, usuario_id, catalogo_id, desarrollador_id, proyecto_ids, etiqueta, cadencia, desde_semana, motivo, activo, creado_por, creado_en, baja_por, baja_en, baja_motivo';

export type ReglaConfig = Pick<
  Fila<'rutina_config'>,
  | 'id'
  | 'usuario_id'
  | 'catalogo_id'
  | 'desarrollador_id'
  | 'proyecto_ids'
  | 'etiqueta'
  | 'cadencia'
  | 'desde_semana'
  | 'motivo'
  | 'activo'
  | 'creado_por'
  | 'creado_en'
  | 'baja_por'
  | 'baja_en'
  | 'baja_motivo'
>;

/**
 * Un elemento del catálogo del CSA (activo o retirado; nunca uno eliminado).
 * `vigente_desde` null = desde siempre. `para_todos` false = solo los CSA de
 * `rutina_catalogo_csas`.
 */
export type ElementoCatalogo = Pick<
  Fila<'rutina_catalogo'>,
  'id' | 'nombre' | 'cadencia' | 'unidad' | 'orden' | 'activo' | 'dia_sugerido' | 'notas' | 'vigente_desde' | 'para_todos'
>;

const COLUMNAS_CATALOGO = 'id, nombre, cadencia, unidad, orden, activo, dia_sugerido, notas, vigente_desde, para_todos';

/**
 * Una reunión de `p_reuniones`. Elementos por proyecto: una por reunión
 * (`proyecto_ids: null` = todos los proyectos del cliente, y entonces va sola).
 * Por cliente y por CSA: a lo más una, solo con `cadencia`.
 */
export type ReunionConfig = {
  proyecto_ids?: string[] | null;
  etiqueta?: string;
  cadencia: string;
};

/** Lo que regresa consolas_config_guardar. */
export interface ResultadoGuardar {
  guardadas: number;
  reemplazadas: number;
  desdeSemana: string;
}

export interface Guardado {
  usuarioId: string;
  catalogoId: string;
  /** null en los elementos por CSA (cartera). */
  desarrolladorId: string | null;
  reuniones: ReunionConfig[];
  motivo: string | null;
}

function numero(valor: unknown): number {
  return typeof valor === 'number' ? valor : 0;
}

/** Lee el jsonb que regresa consolas_config_guardar. */
export function leerResultadoGuardar(datos: Json): ResultadoGuardar {
  const o = datos !== null && typeof datos === 'object' && !Array.isArray(datos) ? datos : {};
  return {
    guardadas: numero(o['guardadas']),
    reemplazadas: numero(o['reemplazadas']),
    desdeSemana: typeof o['desde_semana'] === 'string' ? o['desde_semana'] : '',
  };
}

@Injectable({ providedIn: 'root' })
export class ConfiguracionRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /** Clientes y proyectos del CSA, para el armador de reuniones y el historial. */
  cartera(usuarioId: string): Promise<Resultado<ProyectoCartera[]>> {
    return leer(this.cliente.funcion('consolas_config_cartera', { p_usuario_id: usuarioId }));
  }

  /** Lo que el sistema generaría esa semana, incluidas las que no tocan (`se_genera = false`). */
  async plan(usuarioId: string, semana: string): Promise<Resultado<FilaPlan[]>> {
    const r = await leer(this.cliente.funcion('consolas_config_plan', { p_usuario_id: usuarioId, p_semana: semana }));
    if (!r.ok) return r;
    return exito(r.datos as FilaPlan[]);
  }

  async guardar(g: Guardado): Promise<Resultado<ResultadoGuardar>> {
    const r = await leer(
      this.cliente.funcion('consolas_config_guardar', {
        p_usuario_id: g.usuarioId,
        p_catalogo_id: g.catalogoId,
        // En los elementos por CSA va null: la regla es del CSA, no de un cliente.
        // (El tipo generado no admite null en un parámetro sin valor por omisión.)
        p_desarrollador_id: g.desarrolladorId as string,
        p_reuniones: g.reuniones,
        ...(g.motivo ? { p_motivo: g.motivo } : {}),
      }),
    );
    if (!r.ok) return r;
    return exito(leerResultadoGuardar(r.datos));
  }

  /** Reglas vigentes de un elemento para un cliente (o para el CSA): de aquí se precarga el diálogo. */
  reglasVigentes(usuarioId: string, catalogoId: string, desarrolladorId: string | null): Promise<Resultado<ReglaConfig[]>> {
    const q = this.cliente
      .lectura('rutina_config')
      .select(COLUMNAS_REGLA)
      .eq('usuario_id', usuarioId)
      .eq('catalogo_id', catalogoId)
      .eq('activo', true);
    return leer(desarrolladorId ? q.eq('desarrollador_id', desarrolladorId) : q.is('desarrollador_id', null));
  }

  /** Historial del CSA: reglas vigentes y reemplazadas, la más nueva primero. Nada se borra. */
  historial(usuarioId: string): Promise<Resultado<ReglaConfig[]>> {
    return leer(
      this.cliente
        .lectura('rutina_config')
        .select(COLUMNAS_REGLA)
        .eq('usuario_id', usuarioId)
        .order('creado_en', { ascending: false })
        .limit(300),
    );
  }

  /** Quitarle una instancia al CSA desde el lunes siguiente (motivo obligatorio). Regresa esa semana. */
  async quitarDeCsa(usuarioId: string, catalogoId: string, motivo: string): Promise<Resultado<string>> {
    const r = await leer(
      this.cliente.funcion('consolas_config_quitar_de_csa', {
        p_usuario_id: usuarioId,
        p_catalogo_id: catalogoId,
        p_motivo: motivo,
      }),
    );
    return r.ok ? exito(textoDe(r.datos, 'desde_semana')) : r;
  }

  /** Devolverle la instancia al CSA, con sus reglas por cliente. Regresa la semana desde la que aplica. */
  async devolverACsa(usuarioId: string, catalogoId: string, motivo: string | null): Promise<Resultado<string>> {
    const r = await leer(
      this.cliente.funcion('consolas_config_devolver_a_csa', {
        p_usuario_id: usuarioId,
        p_catalogo_id: catalogoId,
        ...(motivo ? { p_motivo: motivo } : {}),
      }),
    );
    return r.ok ? exito(textoDe(r.datos, 'desde_semana')) : r;
  }

  /**
   * El catálogo de los CSA (`rol = 'csa'`), activas y retiradas, en `orden`. Las
   * eliminadas no salen en la Configuración. (Solo aquí: la rutina, Compromisos y
   * Estadísticas nunca filtran por `eliminado_en` ni por `activo`.)
   */
  catalogo(): Promise<Resultado<ElementoCatalogo[]>> {
    return leer(
      this.cliente
        .lectura('rutina_catalogo')
        .select(COLUMNAS_CATALOGO)
        .eq('rol', 'csa')
        .is('eliminado_en', null)
        .order('orden'),
    );
  }
}
