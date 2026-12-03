import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
// TEMPORAL: ver supabase.pendiente.ts (al regenerar los tipos, importar Database de '../nucleo/supabase.types').
import type { Database } from '../nucleo/supabase.pendiente';
import type { Json } from '../nucleo/supabase.types';
import { exito, type Resultado } from '../nucleo/resultado';

// Catálogo de la rutina (el mismo para todos los CSAs). Los directores agregan,
// retiran y reactivan instancias solo por tres funciones (migración
// 20261205000000_consolas_catalogo_editable). Nada se borra: retirar es
// `activo = false`, y cada cambio queda en `rutina_catalogo_cambios`.
// Todo aplica desde el lunes siguiente; la semana en curso no cambia.

export type CambioCatalogo = Database['public']['Tables']['rutina_catalogo_cambios']['Row'];

export interface NuevaInstancia {
  nombre: string;
  unidad: string;
  cadencia: string;
  diaSugerido: string | null;
  notas: string | null;
  requiereEvidencia: boolean;
  motivo: string | null;
}

/** Lo que regresan las tres funciones: el id y la semana desde la que aplica. */
export interface CambioAplicado {
  id: string;
  desdeSemana: string;
}

function leerCambio(datos: Json): CambioAplicado {
  const o = datos !== null && typeof datos === 'object' && !Array.isArray(datos) ? datos : {};
  return {
    id: typeof o['id'] === 'string' ? o['id'] : '',
    desdeSemana: typeof o['desde_semana'] === 'string' ? o['desde_semana'] : '',
  };
}

@Injectable({ providedIn: 'root' })
export class CatalogoRepo {
  private readonly cliente = inject(ClienteConsolaService);

  async agregar(n: NuevaInstancia): Promise<Resultado<CambioAplicado>> {
    const r = await leer(
      this.cliente.funcion('consolas_catalogo_agregar', {
        p_nombre: n.nombre,
        p_unidad: n.unidad,
        p_cadencia: n.cadencia,
        p_requiere_evidencia: n.requiereEvidencia,
        ...(n.diaSugerido ? { p_dia_sugerido: n.diaSugerido } : {}),
        ...(n.notas ? { p_notas: n.notas } : {}),
        ...(n.motivo ? { p_motivo: n.motivo } : {}),
      }),
    );
    return r.ok ? exito(leerCambio(r.datos)) : r;
  }

  /** Deja de generarse para todos los CSAs desde el lunes siguiente. El motivo es obligatorio. */
  async retirar(catalogoId: string, motivo: string): Promise<Resultado<CambioAplicado>> {
    const r = await leer(this.cliente.funcion('consolas_catalogo_retirar', { p_catalogo_id: catalogoId, p_motivo: motivo }));
    return r.ok ? exito(leerCambio(r.datos)) : r;
  }

  async reactivar(catalogoId: string, motivo: string | null): Promise<Resultado<CambioAplicado>> {
    const r = await leer(
      this.cliente.funcion('consolas_catalogo_reactivar', {
        p_catalogo_id: catalogoId,
        ...(motivo ? { p_motivo: motivo } : {}),
      }),
    );
    return r.ok ? exito(leerCambio(r.datos)) : r;
  }

  /** Bitácora del catálogo, lo más nuevo primero. */
  cambios(): Promise<Resultado<CambioCatalogo[]>> {
    return leer(
      this.cliente
        .lectura('rutina_catalogo_cambios')
        .select('id, catalogo_id, accion, motivo, hecho_por, hecho_en, desde_semana')
        .order('hecho_en', { ascending: false })
        .limit(200),
    );
  }
}
