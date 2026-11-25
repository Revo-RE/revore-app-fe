// ═══════════════════════════════════════════════════════════════════════════
// PROVISIONAL. Este archivo se reemplaza completo con la salida de:
//
//   npx supabase gen types typescript --project-id xujscamqorwckpqamnie --schema public
//
// Mientras tanto describe, con la misma forma que genera Supabase, solo lo que
// usa la fase 0: la fila propia de `consola_usuarios` y la función
// `consolas_semana_actual`. Las columnas salen del paquete de seguridad
// (02_politicas_consolas.sql). No agregues tablas aquí a mano: las siguientes
// fases esperan los tipos generados.
// ═══════════════════════════════════════════════════════════════════════════

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      consola_usuarios: {
        Row: {
          id: string;
          correo: string;
          nombre: string;
          rol: string;
          csa_nombre: string | null;
          desarrollador_id: string | null;
          activo: boolean;
          creado_en: string;
        };
        Insert: {
          id: string;
          correo: string;
          nombre: string;
          rol: string;
          csa_nombre?: string | null;
          desarrollador_id?: string | null;
          activo?: boolean;
          creado_en?: string;
        };
        Update: {
          id?: string;
          correo?: string;
          nombre?: string;
          rol?: string;
          csa_nombre?: string | null;
          desarrollador_id?: string | null;
          activo?: boolean;
          creado_en?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consolas_semana_actual: {
        Args: never;
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
