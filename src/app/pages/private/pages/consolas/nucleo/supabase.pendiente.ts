import type { Database as Generada, Json } from './supabase.types';

// ═══════════════════════════════════════════════════════════════════════════
// TEMPORAL. Tipos de la migración 20261205000000_consolas_catalogo_editable
// (tabla rutina_catalogo_cambios y funciones consolas_catalogo_*), escritos a
// mano mientras Axel la revisa y la aplica.
//
// Al aplicarla: regenerar supabase.types.ts, borrar este archivo y en
// cliente-consola.service.ts y catalogo.repo.ts importar `Database` de
// './supabase.types'. Si algo de aquí no coincide con la base, ya no compila.
// supabase.types.ts no se edita a mano.
// ═══════════════════════════════════════════════════════════════════════════

type Publico = Generada['public'];

type TablasPendientes = {
  rutina_catalogo_cambios: {
    Row: {
      accion: string;
      catalogo_id: string;
      desde_semana: string;
      hecho_en: string;
      hecho_por: string;
      id: string;
      motivo: string | null;
    };
    ComputedFields: never;
    Insert: {
      accion: string;
      catalogo_id: string;
      desde_semana: string;
      hecho_en?: string;
      hecho_por: string;
      id?: string;
      motivo?: string | null;
    };
    Update: {
      accion?: string;
      catalogo_id?: string;
      desde_semana?: string;
      hecho_en?: string;
      hecho_por?: string;
      id?: string;
      motivo?: string | null;
    };
    Relationships: [
      {
        foreignKeyName: 'rutina_catalogo_cambios_catalogo_id_fkey';
        columns: ['catalogo_id'];
        isOneToOne: false;
        referencedRelation: 'rutina_catalogo';
        referencedColumns: ['id'];
      },
    ];
  };
};

type FuncionesPendientes = {
  consolas_catalogo_agregar: {
    Args: {
      p_cadencia: string;
      p_dia_sugerido?: string;
      p_motivo?: string;
      p_nombre: string;
      p_notas?: string;
      p_requiere_evidencia?: boolean;
      p_unidad: string;
    };
    Returns: Json;
  };
  consolas_catalogo_retirar: {
    Args: { p_catalogo_id: string; p_motivo: string };
    Returns: Json;
  };
  consolas_catalogo_reactivar: {
    Args: { p_catalogo_id: string; p_motivo?: string };
    Returns: Json;
  };
};

/** Los tipos generados más lo de la migración pendiente. */
export type Database = Omit<Generada, 'public'> & {
  public: Omit<Publico, 'Tables' | 'Functions'> & {
    Tables: Publico['Tables'] & TablasPendientes;
    Functions: Publico['Functions'] & FuncionesPendientes;
  };
};
