import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import type { Json } from '../nucleo/supabase.types';
import type { Fila } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

// Catálogo de la rutina (el mismo para todos los CSA). Los directores agregan,
// retiran y reactivan instancias solo por tres funciones (migración
// 20261204010000_consolas_catalogo_altas_bajas); la base rechaza a los demás y
// al conector de Claude (hint 'sin_acceso'). Nada se borra: retirar es
// `activo = false`, y cada cambio queda en `rutina_catalogo_cambios`.
// Todo aplica desde el lunes siguiente; la semana en curso y el histórico no cambian.

export type CambioCatalogo = Pick<
  Fila<'rutina_catalogo_cambios'>,
  'id' | 'catalogo_id' | 'accion' | 'motivo' | 'desde_semana' | 'por' | 'en'
>;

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
}

export interface Agregada {
  id: string;
  desdeSemana: string;
}

export interface Retirada {
  desdeSemana: string;
  /** Filas de esta semana que siguen pendientes: cada CSA las cierra o las salta. */
  pendientesEstaSemana: number;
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

@Injectable({ providedIn: 'root' })
export class CatalogoRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /** Para todos los CSA desde el lunes siguiente. */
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
      }),
    );
    return r.ok ? exito({ id: textoDe(r.datos, 'id'), desdeSemana: textoDe(r.datos, 'desde_semana') }) : r;
  }

  /** Deja de generarse para todos los CSA desde el lunes siguiente. */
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

  /** Historial del catálogo, lo más nuevo primero. */
  cambios(): Promise<Resultado<CambioCatalogo[]>> {
    return leer(
      this.cliente
        .lectura('rutina_catalogo_cambios')
        .select('id, catalogo_id, accion, motivo, desde_semana, por, en')
        .order('en', { ascending: false })
        .limit(300),
    );
  }
}
