import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, contar, leer } from './cliente-consola.service';
import type { Json } from '../nucleo/supabase.types';
import type { Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

// Propuestas de Claude (revisión de notas de Gemini, o compromisos que el CSA
// le dicta en una junta en vivo). Claude no escribe en la rutina ni en
// actividades: deja propuestas. La base rechaza cualquier UPDATE
// directo a propuestas_claude; aquí solo se leen, y se cambian con las cuatro
// funciones de la base, con la sesión del usuario.

// Un solo literal: supabase-js infiere el tipo de la fila desde este texto.
const COLUMNAS_PROPUESTA =
  'id, tipo, csa_nombre, semana, origen, contexto, vinculo, documento_id, documento_url, documento_titulo, reunion_fecha, instancia_id, cliente_nombre, proyecto_id, titulo, responsable_rol, responsable_nombre, vence, metrica_exito, detalle, cita, flags, estado, original, editado_en, editado_por, motivo_descarte, actividad_id, resuelto_en, creado_en';

export type Propuesta = Pick<
  Fila<'propuestas_claude'>,
  | 'id'
  | 'tipo'
  | 'csa_nombre'
  | 'semana'
  /** 'nota' (de una nota de Gemini) o 'conversacion' (el CSA la dictó en vivo; siempre un compromiso). */
  | 'origen'
  /** En 'conversacion': dónde y cuándo se acordó ("Junta con Axel (Revo), 3 dic 2026, en vivo"). */
  | 'contexto'
  /** La propuesta de evidencia que creó la base al vincular la nota a lo acordado en vivo. */
  | 'vinculo'
  /** Los tres `documento_*` son null en 'conversacion' hasta que se vincula la nota. */
  | 'documento_id'
  | 'documento_url'
  | 'documento_titulo'
  | 'reunion_fecha'
  | 'instancia_id'
  | 'cliente_nombre'
  | 'proyecto_id'
  | 'titulo'
  | 'responsable_rol'
  | 'responsable_nombre'
  | 'vence'
  | 'metrica_exito'
  | 'detalle'
  /** Frase textual de la nota que respalda el compromiso. Al aceptar, la base la copia al detalle. */
  | 'cita'
  /** Notas cortas de Claude ("Fecha inferida", "Dueño por definir", …). Solo lectura. */
  | 'flags'
  | 'estado'
  | 'original'
  | 'editado_en'
  | 'editado_por'
  | 'motivo_descarte'
  | 'actividad_id'
  | 'resuelto_en'
  | 'creado_en'
>;

const COLUMNAS_CORRIDA = 'csa_nombre, ejecutado_en, notas_revisadas, propuestas_nuevas';

export type Corrida = Pick<Fila<'propuestas_corridas'>, 'csa_nombre' | 'ejecutado_en' | 'notas_revisadas' | 'propuestas_nuevas'>;

/**
 * De quién son las propuestas que se leen. La base deja a todo el staff leer
 * todas; la pantalla filtra:
 *   - el CSA, siempre por `usuario_id` = el usuario conectado;
 *   - el director, por el `csa_nombre` que eligió (solo lectura).
 */
export type DuenoPropuestas = { usuarioId: string } | { csaNombre: string };

/** Claves que acepta `consolas_editar_propuesta`. null limpia el campo. */
export type CambiosPropuesta = Partial<
  Record<
    | 'titulo'
    | 'responsable_rol'
    | 'responsable_nombre'
    | 'vence'
    | 'metrica_exito'
    | 'detalle'
    | 'proyecto_id'
    | 'cliente_nombre'
    | 'instancia_id',
    string | null
  >
>;

@Injectable({ providedIn: 'root' })
export class PropuestasRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /** Pendientes, de la reunión más reciente a la más vieja. */
  pendientes(de: DuenoPropuestas): Promise<Resultado<Propuesta[]>> {
    const base = this.cliente.lectura('propuestas_claude').select(COLUMNAS_PROPUESTA);
    const filtrada = 'usuarioId' in de ? base.eq('usuario_id', de.usuarioId) : base.eq('csa_nombre', de.csaNombre);
    return leer(
      filtrada
        .eq('estado', 'pendiente')
        .order('reunion_fecha', { ascending: false, nullsFirst: false })
        .order('creado_en'),
    );
  }

  /** Resueltas (aceptadas o descartadas) desde una fecha, por páginas. */
  resueltas(de: DuenoPropuestas, desdeIso: string, desde: number, cuantas: number): Promise<Resultado<Propuesta[]>> {
    const base = this.cliente.lectura('propuestas_claude').select(COLUMNAS_PROPUESTA);
    const filtrada = 'usuarioId' in de ? base.eq('usuario_id', de.usuarioId) : base.eq('csa_nombre', de.csaNombre);
    return leer(
      filtrada
        .in('estado', ['aceptada', 'descartada'])
        .gte('resuelto_en', desdeIso)
        .order('resuelto_en', { ascending: false })
        .range(desde, desde + cuantas - 1),
    );
  }

  /** Pendientes del usuario conectado (el contador de la pestaña). */
  contarPendientes(usuarioId: string): Promise<Resultado<number>> {
    return contar(
      this.cliente
        .lectura('propuestas_claude')
        .select('id', { count: 'exact', head: true })
        .eq('usuario_id', usuarioId)
        .eq('estado', 'pendiente'),
    );
  }

  ultimaCorrida(de: DuenoPropuestas): Promise<Resultado<Corrida | null>> {
    const base = this.cliente.lectura('propuestas_corridas').select(COLUMNAS_CORRIDA);
    const filtrada = 'usuarioId' in de ? base.eq('usuario_id', de.usuarioId) : base.eq('csa_nombre', de.csaNombre);
    return leer(filtrada.order('ejecutado_en', { ascending: false }).limit(1).maybeSingle());
  }

  /** La última corrida de cada CSA (para el director). */
  async ultimasCorridas(): Promise<Resultado<Corrida[]>> {
    const r = await leer(
      this.cliente.lectura('propuestas_corridas').select(COLUMNAS_CORRIDA).order('ejecutado_en', { ascending: false }).limit(500),
    );
    if (!r.ok) return r;
    const porCsa = new Map<string, Corrida>();
    for (const c of r.datos) if (!porCsa.has(c.csa_nombre)) porCsa.set(c.csa_nombre, c);
    return exito([...porCsa.values()].sort((a, b) => a.csa_nombre.localeCompare(b.csa_nombre)));
  }

  // ─── Las cuatro funciones: la única forma de cambiar una propuesta ──────

  /** Guarda solo las claves que cambiaron. */
  editar(id: string, cambios: CambiosPropuesta): Promise<Resultado<unknown>> {
    return leer(this.cliente.funcion('consolas_editar_propuesta', { p_id: id, p_cambios: cambios as Json }));
  }

  /** Marca la nota como evidencia de una instancia (crea o mueve la propuesta de evidencia). */
  evidenciaDeNota(documentoId: string, instanciaId: string): Promise<Resultado<string>> {
    return leer(
      this.cliente.funcion('consolas_evidencia_de_nota', { p_documento_id: documentoId, p_instancia_id: instanciaId }),
    );
  }

  /** Acepta con solo el id (y la persona, si se eligió): las ediciones se guardan antes. */
  aceptar(id: string, responsableId: string | null): Promise<Resultado<string>> {
    const args = responsableId ? { p_id: id, p_responsable_id: responsableId } : { p_id: id };
    return leer(this.cliente.funcion('consolas_aceptar_propuesta', args));
  }

  descartar(id: string, motivo: string): Promise<Resultado<unknown>> {
    return leer(this.cliente.funcion('consolas_descartar_propuesta', { p_id: id, p_motivo: motivo }));
  }
}
