import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, contar, leer } from './cliente-consola.service';
import type { Json } from '../nucleo/supabase.types';
import type { Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

// Propuestas de Claude (revisión de notas de Gemini). Claude no escribe en la
// rutina ni en actividades: deja propuestas. La base rechaza cualquier UPDATE
// directo a propuestas_claude; aquí solo se leen, y se cambian con las cuatro
// funciones de la base, con la sesión del usuario.

// Un solo literal: supabase-js infiere el tipo de la fila desde este texto.
const COLUMNAS_PROPUESTA =
  'id, tipo, csa_nombre, semana, documento_id, documento_url, documento_titulo, reunion_fecha, instancia_id, cliente_nombre, proyecto_id, titulo, responsable_rol, responsable_nombre, vence, metrica_exito, detalle, estado, original, editado_en, editado_por, motivo_descarte, actividad_id, resuelto_en, creado_en';

export type Propuesta = Pick<
  Fila<'propuestas_claude'>,
  | 'id'
  | 'tipo'
  | 'csa_nombre'
  | 'semana'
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

  /** Pendientes del CSA, de la reunión más reciente a la más vieja. */
  pendientes(csaNombre: string): Promise<Resultado<Propuesta[]>> {
    return leer(
      this.cliente
        .lectura('propuestas_claude')
        .select(COLUMNAS_PROPUESTA)
        .eq('csa_nombre', csaNombre)
        .eq('estado', 'pendiente')
        .order('reunion_fecha', { ascending: false, nullsFirst: false })
        .order('creado_en'),
    );
  }

  /** Resueltas (aceptadas o descartadas) desde una fecha, por páginas. */
  resueltas(csaNombre: string, desdeIso: string, desde: number, cuantas: number): Promise<Resultado<Propuesta[]>> {
    return leer(
      this.cliente
        .lectura('propuestas_claude')
        .select(COLUMNAS_PROPUESTA)
        .eq('csa_nombre', csaNombre)
        .in('estado', ['aceptada', 'descartada'])
        .gte('resuelto_en', desdeIso)
        .order('resuelto_en', { ascending: false })
        .range(desde, desde + cuantas - 1),
    );
  }

  contarPendientes(csaNombre: string): Promise<Resultado<number>> {
    return contar(
      this.cliente
        .lectura('propuestas_claude')
        .select('id', { count: 'exact', head: true })
        .eq('csa_nombre', csaNombre)
        .eq('estado', 'pendiente'),
    );
  }

  ultimaCorrida(csaNombre: string): Promise<Resultado<Corrida | null>> {
    return leer(
      this.cliente
        .lectura('propuestas_corridas')
        .select(COLUMNAS_CORRIDA)
        .eq('csa_nombre', csaNombre)
        .order('ejecutado_en', { ascending: false })
        .limit(1)
        .maybeSingle(),
    );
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
