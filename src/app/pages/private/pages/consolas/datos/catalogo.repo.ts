import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import type { Json } from '../nucleo/supabase.types';
import type { Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

// Catálogo de la rutina (uno solo; cada instancia es para todos los CSA o solo
// para algunos). Los directores agregan, retiran, reactivan, eliminan (solo
// retiradas) y cambian para qué CSA es una instancia, solo por las funciones
// consolas_catalogo_* (migraciones 20261204010000_consolas_catalogo_altas_bajas y
// 20261211000000_consolas_catalogo_alcance); la base rechaza a los demás y al
// conector de Claude (hint 'sin_acceso'). Nada se borra: retirar es
// `activo = false`, eliminar marca `eliminado_en` (la fila y su histórico se
// quedan), y cada cambio queda en `rutina_catalogo_cambios`.
// Todo aplica desde el lunes siguiente; la semana en curso y el histórico no cambian.

export type CambioCatalogo = Pick<
  Fila<'rutina_catalogo_cambios'>,
  'id' | 'catalogo_id' | 'accion' | 'motivo' | 'desde_semana' | 'por' | 'en'
> & {
  /** Nombre de la instancia, también de las eliminadas (que ya no salen en el catálogo). */
  instancia: string | null;
};

/** Un CSA asignado a una instancia que no es para todos (solo las asignaciones activas). */
export type AsignacionCsa = Pick<Fila<'rutina_catalogo_csas'>, 'catalogo_id' | 'usuario_id' | 'desde_semana'>;

export interface NuevaInstancia {
  nombre: string;
  unidad: string;
  cadencia: string;
  diaSugerido: string | null;
  notas: string | null;
  requiereEvidencia: boolean;
  /** Va después de esta instancia; null = al final. */
  despuesDe: string | null;
  motivo: string;
  /** Solo para estos CSA; null = todos los CSA. */
  usuarioIds: string[] | null;
}

/** Para quién quedó una instancia, según la base. */
export interface ParaQuien {
  paraTodos: boolean;
  /** Nombres de los CSA (vacío si es para todos). */
  csas: string[];
}

export interface Agregada extends ParaQuien {
  id: string;
  desdeSemana: string;
}

export interface Retirada {
  desdeSemana: string;
  /** Filas de esta semana que siguen pendientes: cada CSA las cierra o las salta. */
  pendientesEstaSemana: number;
}

export interface AlcanceCambiado extends ParaQuien {
  desdeSemana: string;
}

/** El jsonb que regresan las funciones, como objeto (o vacío). */
export function objetoDe(datos: Json): { [clave: string]: Json | undefined } {
  return datos !== null && typeof datos === 'object' && !Array.isArray(datos) ? datos : {};
}

export function textoDe(datos: Json, clave: string): string {
  const v = objetoDe(datos)[clave];
  return typeof v === 'string' ? v : '';
}

export function numeroDe(datos: Json, clave: string): number {
  const v = objetoDe(datos)[clave];
  return typeof v === 'number' ? v : 0;
}

/** Una lista de textos del jsonb (los que no son texto se ignoran). */
export function textosDe(datos: Json, clave: string): string[] {
  const v = objetoDe(datos)[clave];
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

/** `para_todos` y `csas` de la respuesta. Sin `para_todos`, cuenta como para todos. */
export function paraQuienDe(datos: Json): ParaQuien {
  const v = objetoDe(datos)['para_todos'];
  const paraTodos = typeof v === 'boolean' ? v : true;
  return { paraTodos, csas: paraTodos ? [] : textosDe(datos, 'csas') };
}

@Injectable({ providedIn: 'root' })
export class CatalogoRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /** Para todos los CSA (o solo para algunos) desde el lunes siguiente. */
  async agregar(n: NuevaInstancia): Promise<Resultado<Agregada>> {
    const r = await leer(
      this.cliente.funcion('consolas_catalogo_agregar', {
        p_nombre: n.nombre,
        p_unidad: n.unidad,
        p_cadencia: n.cadencia,
        p_motivo: n.motivo,
        p_requiere_evidencia: n.requiereEvidencia,
        ...(n.diaSugerido ? { p_dia_sugerido: n.diaSugerido } : {}),
        ...(n.notas ? { p_notas: n.notas } : {}),
        ...(n.despuesDe ? { p_despues_de: n.despuesDe } : {}),
        // Sin la lista (null en la base) = todos los CSA.
        ...(n.usuarioIds?.length ? { p_usuario_ids: n.usuarioIds } : {}),
      }),
    );
    return r.ok
      ? exito({ id: textoDe(r.datos, 'id'), desdeSemana: textoDe(r.datos, 'desde_semana'), ...paraQuienDe(r.datos) })
      : r;
  }

  /** Deja de generarse para sus CSA desde el lunes siguiente. */
  async retirar(catalogoId: string, motivo: string): Promise<Resultado<Retirada>> {
    const r = await leer(this.cliente.funcion('consolas_catalogo_retirar', { p_catalogo_id: catalogoId, p_motivo: motivo }));
    return r.ok
      ? exito({ desdeSemana: textoDe(r.datos, 'desde_semana'), pendientesEstaSemana: numeroDe(r.datos, 'pendientes_esta_semana') })
      : r;
  }

  /** Regresa la semana desde la que vuelve a generarse. */
  async reactivar(catalogoId: string, motivo: string): Promise<Resultado<string>> {
    const r = await leer(this.cliente.funcion('consolas_catalogo_reactivar', { p_catalogo_id: catalogoId, p_motivo: motivo }));
    return r.ok ? exito(textoDe(r.datos, 'desde_semana')) : r;
  }

  /**
   * Cambia para quién es una instancia (null = todos los CSA). Un CSA que se
   * agrega la recibe desde la próxima semana; uno que se quita deja de recibirla
   * en la generación del lunes.
   */
  async alcance(catalogoId: string, usuarioIds: string[] | null, motivo: string): Promise<Resultado<AlcanceCambiado>> {
    const r = await leer(
      this.cliente.funcion('consolas_catalogo_alcance', {
        p_catalogo_id: catalogoId,
        // Vacío = todos los CSA (la base lo trata igual que null).
        p_usuario_ids: usuarioIds ?? [],
        p_motivo: motivo,
      }),
    );
    return r.ok ? exito({ desdeSemana: textoDe(r.datos, 'desde_semana'), ...paraQuienDe(r.datos) }) : r;
  }

  /**
   * Elimina una instancia retirada: sale de la Configuración y no se puede
   * reactivar. Su fila y sus filas de rutina pasadas se quedan. Regresa cuántas.
   */
  async eliminar(catalogoId: string, motivo: string): Promise<Resultado<number>> {
    const r = await leer(this.cliente.funcion('consolas_catalogo_eliminar', { p_catalogo_id: catalogoId, p_motivo: motivo }));
    return r.ok ? exito(numeroDe(r.datos, 'filas_historicas')) : r;
  }

  /** Los CSA asignados (activos) de las instancias que no son para todos. */
  asignaciones(): Promise<Resultado<AsignacionCsa[]>> {
    return leer(
      this.cliente.lectura('rutina_catalogo_csas').select('catalogo_id, usuario_id, desde_semana').eq('activo', true),
    );
  }

  /** Historial del catálogo, lo más nuevo primero, con el nombre de la instancia. */
  async cambios(): Promise<Resultado<CambioCatalogo[]>> {
    const r = await leer(
      this.cliente
        .lectura('rutina_catalogo_cambios')
        .select('id, catalogo_id, accion, motivo, desde_semana, por, en, rutina_catalogo(nombre)')
        .order('en', { ascending: false })
        .limit(300),
    );
    if (!r.ok) return r;
    return exito(r.datos.map(({ rutina_catalogo, ...c }) => ({ ...c, instancia: rutina_catalogo?.nombre ?? null })));
  }
}
