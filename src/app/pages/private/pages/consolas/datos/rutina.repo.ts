import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, escribirUna, leer } from './cliente-consola.service';
import type { Database } from '../nucleo/supabase.types';
import type { Cambios, Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';
import { carteraDe, idsPorNombrar, type Cartera } from '../nucleo/cartera';
import { ProyectosRepo } from './proyectos.repo';
import { numeroDe, textoDe } from './catalogo.repo';

// Rutina: `rutina_instancias` (la genera la base cada lunes) y su catálogo.
// La app solo actualiza instancias: hecha, saltada y casillas de la rutina diaria.
// El sellado, el candado y el motivo de salto los vigila la base.
// `proyecto_ids` y `config_id` (reuniones agrupadas por la configuración del
// director) solo se leen: la app nunca los escribe.
// Las instancias por evento (mini-sesiones) no las genera el lunes: el CSA las
// crea en la semana en curso con consolas_crear_por_evento, con su disparador y
// qué pasó (`disparador`, `motivo_creacion`, `ocurrencia`).

// Un solo literal (no concatenado): supabase-js infiere el tipo de la fila desde este texto.
const COLUMNAS_INSTANCIA =
  'id, catalogo_id, semana, csa_nombre, cliente_nombre, proyecto_id, proyecto_nombre, proyecto_ids, config_id, contraparte_nombre, fecha_objetivo, estatus, dias, evidencia_url, sin_hallazgos, justificacion, motivo_salto, hecha_en, disparador, motivo_creacion, ocurrencia';

export type InstanciaRutina = Pick<
  Fila<'rutina_instancias'>,
  | 'id'
  | 'catalogo_id'
  | 'semana'
  | 'csa_nombre'
  | 'cliente_nombre'
  | 'proyecto_id'
  | 'proyecto_nombre'
  | 'proyecto_ids'
  | 'config_id'
  | 'contraparte_nombre'
  | 'fecha_objetivo'
  | 'estatus'
  | 'dias'
  | 'evidencia_url'
  | 'sin_hallazgos'
  | 'justificacion'
  | 'motivo_salto'
  | 'hecha_en'
  /** Por evento: qué la provocó (bandera_roja, pedido_fuera_de_rutina, evento_de_mercado, crisis, otro). */
  | 'disparador'
  /** Por evento: qué pasó, como lo escribió el CSA (máx. 500). */
  | 'motivo_creacion'
  /** 1, 2, 3… si el mismo proyecto (o cliente) tiene más de una esa semana. Las generadas, siempre 1. */
  | 'ocurrencia'
>;

const COLUMNAS_CATALOGO = 'id, clave, nombre, cadencia, unidad, dia_sugerido, requiere_evidencia, orden, notas';

export type CatalogoRutina = Pick<
  Fila<'rutina_catalogo'>,
  'id' | 'clave' | 'nombre' | 'cadencia' | 'unidad' | 'dia_sugerido' | 'requiere_evidencia' | 'orden' | 'notas'
>;

export type { ProyectoDelCsa } from '../nucleo/cartera';

/**
 * Una instancia del catálogo que podría ser por evento. La pantalla decide
 * cuáles le tocan al CSA (cadencia, vigencia y para quién es).
 */
export type CatalogoPorEvento = Pick<
  Fila<'rutina_catalogo'>,
  'id' | 'nombre' | 'cadencia' | 'unidad' | 'notas' | 'orden' | 'vigente_desde' | 'para_todos'
>;

/** Un proyecto del CSA (su cartera y los que ya tiene en su rutina), de consolas_mis_proyectos. */
export type ProyectoMio = Database['public']['Functions']['consolas_mis_proyectos']['Returns'][number];

export interface NuevaPorEvento {
  catalogoId: string;
  disparador: string;
  motivo: string;
  /** En las por proyecto. */
  proyectoId: string | null;
  /** En las por cliente. */
  clienteNombre: string | null;
}

/** Lo que regresa consolas_crear_por_evento. */
export interface PorEventoCreada {
  instanciaId: string;
  semana: string;
  ocurrencia: number;
}

/**
 * Lo que la app puede mandar en un update de `rutina_instancias`. Nunca
 * `proyecto_ids` ni `config_id`: los pone el generador (la base los ignora si
 * vienen de la app).
 */
type CambiosInstancia = Omit<Cambios<'rutina_instancias'>, 'proyecto_ids' | 'config_id'>;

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
  private readonly proyectos = inject(ProyectosRepo);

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
    const cambios: CambiosInstancia = {
      estatus: 'hecha',
      sin_hallazgos: cierre.sinHallazgos,
      hecha_en: new Date().toISOString(),
    };
    if (cierre.evidenciaUrl) cambios.evidencia_url = cierre.evidenciaUrl;
    if (cierre.sinHallazgos) cambios.justificacion = cierre.justificacion ?? null;
    return this.actualizar(id, cambios);
  }

  /**
   * Hecha o saltada → pendiente. La base solo lo permite en la semana en curso
   * y limpia `hecha_en` sola. Al reabrir una saltada se limpia `motivo_salto`
   * (el motivo solo se exige mientras está saltada); la pantalla lo precarga.
   * La evidencia y la justificación se conservan.
   */
  reabrir(id: string, eraSaltada: boolean): Promise<Resultado<InstanciaRutina>> {
    return this.actualizar(id, eraSaltada ? { estatus: 'pendiente', motivo_salto: null } : { estatus: 'pendiente' });
  }

  /**
   * La cartera del CSA (clientes y proyectos) según sus filas de rutina de esa
   * semana. Es la única fuente de clientes y proyectos: nunca texto libre.
   */
  async carteraDeSemana(semana: string, csaNombre: string): Promise<Resultado<Cartera>> {
    const r = await leer(
      this.cliente
        .lectura('rutina_instancias')
        .select('proyecto_id, proyecto_nombre, cliente_nombre, proyecto_ids, config_id')
        .eq('semana', semana)
        .eq('csa_nombre', csaNombre),
    );
    if (!r.ok) return r;
    return exito(carteraDe(r.datos, await this.nombresDeProyectos(idsPorNombrar(r.datos))));
  }

  /**
   * Nombres (lista madre) de los proyectos que cubren las reuniones agrupadas.
   * Si la lectura falla, mapa vacío: esos proyectos no se ofrecen y la tabla
   * muestra solo el conteo.
   */
  async nombresDeProyectos(ids: string[]): Promise<ReadonlyMap<string, string>> {
    if (!ids.length) return new Map();
    const r = await this.proyectos.nombres(ids);
    if (!r.ok) console.warn('[consolas] No se leyeron los nombres de proyectos', r.error);
    return r.ok ? r.datos : new Map();
  }

  /**
   * Lo que el CSA podría crear por evento: las instancias activas del catálogo
   * de los CSA (sin las eliminadas) y las que tiene asignadas. No es histórico:
   * la rutina misma nunca filtra por `activo` ni por `eliminado_en`.
   */
  async porEventoPosibles(usuarioId: string): Promise<Resultado<{ catalogo: CatalogoPorEvento[]; asignadas: string[] }>> {
    const [catalogo, asignadas] = await Promise.all([
      leer(
        this.cliente
          .lectura('rutina_catalogo')
          .select('id, nombre, cadencia, unidad, notas, orden, vigente_desde, para_todos')
          .eq('rol', 'csa')
          .eq('activo', true)
          .is('eliminado_en', null)
          .order('orden'),
      ),
      leer(
        this.cliente.lectura('rutina_catalogo_csas').select('catalogo_id').eq('usuario_id', usuarioId).eq('activo', true),
      ),
    ]);
    if (!catalogo.ok) return catalogo;
    // Sin las asignaciones, quedan las que son para todos (la mini-sesión lo es).
    if (!asignadas.ok) console.warn('[consolas] No se leyeron las instancias asignadas', asignadas.error);
    return exito({ catalogo: catalogo.datos, asignadas: asignadas.ok ? asignadas.datos.map(a => a.catalogo_id) : [] });
  }

  /** Proyectos del CSA de la sesión (cartera y los de su rutina), para elegir el de la mini-sesión. */
  misProyectos(): Promise<Resultado<ProyectoMio[]>> {
    return leer(this.cliente.funcion('consolas_mis_proyectos'));
  }

  /** Crea la instancia por evento en la semana en curso, para el CSA de la sesión. */
  async crearPorEvento(n: NuevaPorEvento): Promise<Resultado<PorEventoCreada>> {
    const r = await leer(
      this.cliente.funcion('consolas_crear_por_evento', {
        p_catalogo_id: n.catalogoId,
        p_disparador: n.disparador,
        p_motivo: n.motivo,
        ...(n.proyectoId ? { p_proyecto_id: n.proyectoId } : {}),
        ...(n.clienteNombre ? { p_cliente_nombre: n.clienteNombre } : {}),
      }),
    );
    if (!r.ok) return r;
    return exito({
      instanciaId: textoDe(r.datos, 'instancia_id'),
      semana: textoDe(r.datos, 'semana'),
      ocurrencia: numeroDe(r.datos, 'ocurrencia') || 1,
    });
  }

  saltar(id: string, motivo: string): Promise<Resultado<InstanciaRutina>> {
    return this.actualizar(id, { estatus: 'saltada', motivo_salto: motivo });
  }

  /** Casillas L–V de la rutina diaria. */
  marcarDias(id: string, dias: Record<string, boolean>): Promise<Resultado<InstanciaRutina>> {
    return this.actualizar(id, { dias });
  }

  private actualizar(id: string, cambios: CambiosInstancia): Promise<Resultado<InstanciaRutina>> {
    return escribirUna(
      this.cliente.tabla('rutina_instancias').update(cambios).eq('id', id).select(COLUMNAS_INSTANCIA).maybeSingle(),
    );
  }
}
