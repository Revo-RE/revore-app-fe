export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      actividades: {
        Row: {
          actualizado_en: string
          bloque: string | null
          checklist_actividad_id: string | null
          cliente_nombre: string | null
          creado_en: string
          creado_por: string | null
          csa_nombre: string
          cumplida_en: string | null
          detalle: string | null
          estatus: string
          evidencia_url: string | null
          id: string
          instancia_id: string | null
          metrica_canonica: string | null
          metrica_exito: string
          origen: string
          proyecto_id: string | null
          proyecto_nombre: string | null
          responsable_id: string | null
          responsable_rol: string | null
          titulo: string
          umbral: number | null
          vence: string | null
          ventana_dias: number | null
          verificacion: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          bloque?: string | null
          checklist_actividad_id?: string | null
          cliente_nombre?: string | null
          creado_en?: string
          creado_por?: string | null
          csa_nombre: string
          cumplida_en?: string | null
          detalle?: string | null
          estatus?: string
          evidencia_url?: string | null
          id?: string
          instancia_id?: string | null
          metrica_canonica?: string | null
          metrica_exito: string
          origen: string
          proyecto_id?: string | null
          proyecto_nombre?: string | null
          responsable_id?: string | null
          responsable_rol?: string | null
          titulo: string
          umbral?: number | null
          vence?: string | null
          ventana_dias?: number | null
          verificacion?: string
        }
        Update: {
          actualizado_en?: string
          bloque?: string | null
          checklist_actividad_id?: string | null
          cliente_nombre?: string | null
          creado_en?: string
          creado_por?: string | null
          csa_nombre?: string
          cumplida_en?: string | null
          detalle?: string | null
          estatus?: string
          evidencia_url?: string | null
          id?: string
          instancia_id?: string | null
          metrica_canonica?: string | null
          metrica_exito?: string
          origen?: string
          proyecto_id?: string | null
          proyecto_nombre?: string | null
          responsable_id?: string | null
          responsable_rol?: string | null
          titulo?: string
          umbral?: number | null
          vence?: string | null
          ventana_dias?: number | null
          verificacion?: string
        }
        Relationships: [
          {
            foreignKeyName: "actividades_checklist_actividad_id_fkey"
            columns: ["checklist_actividad_id"]
            isOneToOne: false
            referencedRelation: "checklist_actividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actividades_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "rutina_instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "actividades_responsable_id_fkey"
            columns: ["responsable_id"]
            isOneToOne: false
            referencedRelation: "responsables"
            referencedColumns: ["id"]
          },
        ]
      }
      advisors: {
        Row: {
          id: string
          project_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          project_id: string
          role?: string
          user_id: string
        }
        Update: {
          id?: string
          project_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "advisors_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advisors_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "advisors_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "advisors_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_executions: {
        Row: {
          alert_id: string
          error_message: string | null
          finished_at: string | null
          id: string
          resultado: Json | null
          started_at: string
          status: string
          triggered_by: string
          triggered_by_user: string | null
        }
        ComputedFields: never
        Insert: {
          alert_id: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          resultado?: Json | null
          started_at?: string
          status?: string
          triggered_by?: string
          triggered_by_user?: string | null
        }
        Update: {
          alert_id?: string
          error_message?: string | null
          finished_at?: string | null
          id?: string
          resultado?: Json | null
          started_at?: string
          status?: string
          triggered_by?: string
          triggered_by_user?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alert_executions_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "alerts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_executions_triggered_by_user_fkey"
            columns: ["triggered_by_user"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_rules: {
        Row: {
          activo: boolean
          canales: string[]
          created_at: string | null
          developer_id: string | null
          id: string
          metrica: string
          operador: string
          umbral: number
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          canales?: string[]
          created_at?: string | null
          developer_id?: string | null
          id?: string
          metrica: string
          operador: string
          umbral: number
        }
        Update: {
          activo?: boolean
          canales?: string[]
          created_at?: string | null
          developer_id?: string | null
          id?: string
          metrica?: string
          operador?: string
          umbral?: number
        }
        Relationships: [
          {
            foreignKeyName: "alert_rules_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_rules_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alert_rules_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      alerts: {
        Row: {
          activo: boolean
          canal: string
          created_at: string
          destinatarios: NonNullable<Json>
          developer_group_id: string | null
          developer_id: string
          id: string
          last_run: string | null
          next_run: string | null
          nombre: string | null
          periodicidad: NonNullable<Json>
          sub_project_id: string | null
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          canal: string
          created_at?: string
          destinatarios?: NonNullable<Json>
          developer_group_id?: string | null
          developer_id: string
          id?: string
          last_run?: string | null
          next_run?: string | null
          nombre?: string | null
          periodicidad: NonNullable<Json>
          sub_project_id?: string | null
          tipo: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          activo?: boolean
          canal?: string
          created_at?: string
          destinatarios?: NonNullable<Json>
          developer_group_id?: string | null
          developer_id?: string
          id?: string
          last_run?: string | null
          next_run?: string | null
          nombre?: string | null
          periodicidad?: NonNullable<Json>
          sub_project_id?: string | null
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alerts_developer_group_id_fkey"
            columns: ["developer_group_id"]
            isOneToOne: false
            referencedRelation: "developer_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
          {
            foreignKeyName: "alerts_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alerts_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "alerts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      app_user_proyectos: {
        Row: {
          created_at: string
          id: string
          proyecto_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          proyecto_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          proyecto_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_user_proyectos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_user_proyectos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_user_proyectos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "app_user_proyectos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      app_users: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          last_login: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          last_login?: string | null
          role?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          last_login?: string | null
          role?: string
        }
        Relationships: []
      }
      asignacion_csa_cliente: {
        Row: {
          activo: boolean
          cadencia_junta: string | null
          cliente_nombre: string
          creado_en: string
          csa_nombre: string
          desarrollador_id: string | null
          director_nombre: string | null
          id: string
          renovacion: string | null
          servicio: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          cadencia_junta?: string | null
          cliente_nombre: string
          creado_en?: string
          csa_nombre: string
          desarrollador_id?: string | null
          director_nombre?: string | null
          id?: string
          renovacion?: string | null
          servicio?: string | null
        }
        Update: {
          activo?: boolean
          cadencia_junta?: string | null
          cliente_nombre?: string
          creado_en?: string
          csa_nombre?: string
          desarrollador_id?: string | null
          director_nombre?: string | null
          id?: string
          renovacion?: string | null
          servicio?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asignacion_csa_cliente_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asignacion_csa_cliente_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asignacion_csa_cliente_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      bitacora: {
        Row: {
          cliente_nombre: string
          contenido: string | null
          creado_en: string
          csa_nombre: string | null
          desarrollador_id: string | null
          fecha: string
          id: string
          tipo: string
          titulo: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          cliente_nombre: string
          contenido?: string | null
          creado_en?: string
          csa_nombre?: string | null
          desarrollador_id?: string | null
          fecha?: string
          id?: string
          tipo?: string
          titulo: string
          url?: string | null
        }
        Update: {
          cliente_nombre?: string
          contenido?: string | null
          creado_en?: string
          csa_nombre?: string | null
          desarrollador_id?: string | null
          fecha?: string
          id?: string
          tipo?: string
          titulo?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bitacora_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      Categorias: {
        Row: {
          id: string
          Nombre: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          Nombre: string
        }
        Update: {
          id?: string
          Nombre?: string
        }
        Relationships: []
      }
      checklist_actividades: {
        Row: {
          bloque: string | null
          dias_vs_hito: number | null
          entregable: string | null
          fecha_fija: string | null
          id: string
          notas: string | null
          orden: number
          plantilla_id: string
          rol_responsable: string | null
          titulo: string
        }
        ComputedFields: never
        Insert: {
          bloque?: string | null
          dias_vs_hito?: number | null
          entregable?: string | null
          fecha_fija?: string | null
          id?: string
          notas?: string | null
          orden?: number
          plantilla_id: string
          rol_responsable?: string | null
          titulo: string
        }
        Update: {
          bloque?: string | null
          dias_vs_hito?: number | null
          entregable?: string | null
          fecha_fija?: string | null
          id?: string
          notas?: string | null
          orden?: number
          plantilla_id?: string
          rol_responsable?: string | null
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_actividades_plantilla_id_fkey"
            columns: ["plantilla_id"]
            isOneToOne: false
            referencedRelation: "checklist_plantillas"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_plantillas: {
        Row: {
          activo: boolean
          creado_en: string
          etapa: string
          id: string
          nombre: string
          version: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          creado_en?: string
          etapa: string
          id?: string
          nombre: string
          version?: string
        }
        Update: {
          activo?: boolean
          creado_en?: string
          etapa?: string
          id?: string
          nombre?: string
          version?: string
        }
        Relationships: []
      }
      consola_usuarios: {
        Row: {
          activo: boolean
          correo: string
          creado_en: string
          csa_nombre: string | null
          desarrollador_id: string | null
          id: string
          nombre: string
          rol: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          correo: string
          creado_en?: string
          csa_nombre?: string | null
          desarrollador_id?: string | null
          id: string
          nombre: string
          rol: string
        }
        Update: {
          activo?: boolean
          correo?: string
          creado_en?: string
          csa_nombre?: string | null
          desarrollador_id?: string | null
          id?: string
          nombre?: string
          rol?: string
        }
        Relationships: [
          {
            foreignKeyName: "consola_usuarios_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consola_usuarios_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consola_usuarios_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      Desarrolladores: {
        Row: {
          Desarrollador: string
          Detalles: Json | null
          id: string
        }
        ComputedFields: never
        Insert: {
          Desarrollador: string
          Detalles?: Json | null
          id?: string
        }
        Update: {
          Desarrollador?: string
          Detalles?: Json | null
          id?: string
        }
        Relationships: []
      }
      developer_groups: {
        Row: {
          available_for_services: string[] | null
          created_at: string
          developer_id: string
          display_order: number | null
          group_type: string | null
          id: string
          name: string
          script_arg: string | null
          spreadsheet_id: string | null
        }
        ComputedFields: never
        Insert: {
          available_for_services?: string[] | null
          created_at?: string
          developer_id: string
          display_order?: number | null
          group_type?: string | null
          id?: string
          name: string
          script_arg?: string | null
          spreadsheet_id?: string | null
        }
        Update: {
          available_for_services?: string[] | null
          created_at?: string
          developer_id?: string
          display_order?: number | null
          group_type?: string | null
          id?: string
          name?: string
          script_arg?: string | null
          spreadsheet_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "developer_groups_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "developer_groups_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "developer_groups_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      escalamientos: {
        Row: {
          actividad_id: string | null
          cliente_nombre: string | null
          creado_en: string
          creado_por: string | null
          csa_nombre: string | null
          descripcion: string
          estatus: string
          id: string
          instancia_id: string | null
          metrica: string | null
          nivel: string
          proyecto_nombre: string
          regla_clave: string | null
          resolucion: string | null
          resuelto_en: string | null
          semana_detectado: string
          semanas_en_rojo: number | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          actividad_id?: string | null
          cliente_nombre?: string | null
          creado_en?: string
          creado_por?: string | null
          csa_nombre?: string | null
          descripcion: string
          estatus?: string
          id?: string
          instancia_id?: string | null
          metrica?: string | null
          nivel?: string
          proyecto_nombre: string
          regla_clave?: string | null
          resolucion?: string | null
          resuelto_en?: string | null
          semana_detectado: string
          semanas_en_rojo?: number | null
          tipo: string
        }
        Update: {
          actividad_id?: string | null
          cliente_nombre?: string | null
          creado_en?: string
          creado_por?: string | null
          csa_nombre?: string | null
          descripcion?: string
          estatus?: string
          id?: string
          instancia_id?: string | null
          metrica?: string | null
          nivel?: string
          proyecto_nombre?: string
          regla_clave?: string | null
          resolucion?: string | null
          resuelto_en?: string | null
          semana_detectado?: string
          semanas_en_rojo?: number | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "escalamientos_actividad_id_fkey"
            columns: ["actividad_id"]
            isOneToOne: false
            referencedRelation: "actividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escalamientos_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "rutina_instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escalamientos_regla_clave_fkey"
            columns: ["regla_clave"]
            isOneToOne: false
            referencedRelation: "reglas_escalamiento"
            referencedColumns: ["clave"]
          },
          {
            foreignKeyName: "escalamientos_regla_clave_fkey"
            columns: ["regla_clave"]
            isOneToOne: false
            referencedRelation: "v_escalamientos_detectados"
            referencedColumns: ["regla_clave"]
          },
        ]
      }
      executions: {
        Row: {
          attempts: number
          completed_at: string | null
          created_at: string
          date_range_end: string | null
          date_range_start: string | null
          developer_group_id: string | null
          developer_id: string
          error_message: string | null
          file_url: string | null
          id: string
          recipients: NonNullable<Json>
          report_type_id: string
          retry_after: string | null
          schedule_id: string | null
          status: string
          sub_project_id: string | null
          triggered_by: string
          triggered_by_user: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          developer_group_id?: string | null
          developer_id: string
          error_message?: string | null
          file_url?: string | null
          id?: string
          recipients: NonNullable<Json>
          report_type_id: string
          retry_after?: string | null
          schedule_id?: string | null
          status?: string
          sub_project_id?: string | null
          triggered_by: string
          triggered_by_user?: string | null
        }
        Update: {
          attempts?: number
          completed_at?: string | null
          created_at?: string
          date_range_end?: string | null
          date_range_start?: string | null
          developer_group_id?: string | null
          developer_id?: string
          error_message?: string | null
          file_url?: string | null
          id?: string
          recipients?: NonNullable<Json>
          report_type_id?: string
          retry_after?: string | null
          schedule_id?: string | null
          status?: string
          sub_project_id?: string | null
          triggered_by?: string
          triggered_by_user?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "executions_developer_group_id_fkey"
            columns: ["developer_group_id"]
            isOneToOne: false
            referencedRelation: "developer_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "executions_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "executions_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "executions_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
          {
            foreignKeyName: "executions_report_type_id_fkey"
            columns: ["report_type_id"]
            isOneToOne: false
            referencedRelation: "report_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "executions_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "executions_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "executions_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "executions_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "executions_triggered_by_user_fkey"
            columns: ["triggered_by_user"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      expedientes: {
        Row: {
          actualizado_en: string
          actualizado_por: string | null
          cliente_nombre: string
          csa_nombre: string
          desarrollador_id: string | null
          estado_actual: string | null
          id: string
          prioridades: NonNullable<Json>
          riesgos: NonNullable<Json>
          salud: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          actualizado_por?: string | null
          cliente_nombre: string
          csa_nombre: string
          desarrollador_id?: string | null
          estado_actual?: string | null
          id?: string
          prioridades?: NonNullable<Json>
          riesgos?: NonNullable<Json>
          salud?: string
        }
        Update: {
          actualizado_en?: string
          actualizado_por?: string | null
          cliente_nombre?: string
          csa_nombre?: string
          desarrollador_id?: string | null
          estado_actual?: string | null
          id?: string
          prioridades?: NonNullable<Json>
          riesgos?: NonNullable<Json>
          salud?: string
        }
        Relationships: [
          {
            foreignKeyName: "expedientes_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expedientes_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expedientes_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      lead_creations: {
        Row: {
          created_at: string | null
          extra_details: Json | null
          id: string
          lead_id: string | null
          source_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          extra_details?: Json | null
          id?: string
          lead_id?: string | null
          source_id?: string
        }
        Update: {
          created_at?: string | null
          extra_details?: Json | null
          id?: string
          lead_id?: string | null
          source_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_creations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_creations_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "Origenes"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_operations: {
        Row: {
          created_at: string
          id: string
          lead_id: string | null
          project_id: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lead_id?: string | null
          project_id?: string | null
          status?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          lead_id?: string | null
          project_id?: string | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_operations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_operations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_operations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_operations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      leads: {
        Row: {
          advisor_id: string | null
          created_at: string
          crm_id: string | null
          current_stage: string | null
          details: Json | null
          id: string
          lider_id: string | null
          person_id: string
          project_id: string | null
          status: string | null
          temperature: string | null
        }
        ComputedFields: never
        Insert: {
          advisor_id?: string | null
          created_at?: string
          crm_id?: string | null
          current_stage?: string | null
          details?: Json | null
          id?: string
          lider_id?: string | null
          person_id: string
          project_id?: string | null
          status?: string | null
          temperature?: string | null
        }
        Update: {
          advisor_id?: string | null
          created_at?: string
          crm_id?: string | null
          current_stage?: string | null
          details?: Json | null
          id?: string
          lider_id?: string | null
          person_id?: string
          project_id?: string | null
          status?: string | null
          temperature?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "advisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_lider_id_fkey"
            columns: ["lider_id"]
            isOneToOne: false
            referencedRelation: "advisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "persons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      marketing_ad_accounts: {
        Row: {
          account_name: string | null
          created_at: string
          currency: string | null
          external_account_id: string | null
          id: string
          is_active: boolean
          platform_id: string
          project_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_name?: string | null
          created_at?: string
          currency?: string | null
          external_account_id?: string | null
          id?: string
          is_active?: boolean
          platform_id: string
          project_id: string
          updated_at?: string
        }
        Update: {
          account_name?: string | null
          created_at?: string
          currency?: string | null
          external_account_id?: string | null
          id?: string
          is_active?: boolean
          platform_id?: string
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_ad_accounts_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "marketing_platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_ad_accounts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_ad_accounts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_ad_accounts_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      marketing_ad_metrics: {
        Row: {
          ad_effective_status: string | null
          ad_id: string
          ad_status: string | null
          created_at: string
          date: string
          details: Json | null
          frequency: number | null
          id: string
          impressions: number | null
          leads: number
          network: string | null
          project_id: string
          reach: number | null
          spend: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_effective_status?: string | null
          ad_id: string
          ad_status?: string | null
          created_at?: string
          date: string
          details?: Json | null
          frequency?: number | null
          id?: string
          impressions?: number | null
          leads?: number
          network?: string | null
          project_id: string
          reach?: number | null
          spend?: number
          updated_at?: string
        }
        Update: {
          ad_effective_status?: string | null
          ad_id?: string
          ad_status?: string | null
          created_at?: string
          date?: string
          details?: Json | null
          frequency?: number | null
          id?: string
          impressions?: number | null
          leads?: number
          network?: string | null
          project_id?: string
          reach?: number | null
          spend?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_ad_metrics_ad_id_fkey"
            columns: ["ad_id"]
            isOneToOne: false
            referencedRelation: "marketing_ads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_ad_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_ad_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_ad_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      marketing_ads: {
        Row: {
          ad_name: string
          adset_id: string
          created_at: string
          external_ad_id: string | null
          id: string
          is_active: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_name: string
          adset_id: string
          created_at?: string
          external_ad_id?: string | null
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          ad_name?: string
          adset_id?: string
          created_at?: string
          external_ad_id?: string | null
          id?: string
          is_active?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_ads_adset_id_fkey"
            columns: ["adset_id"]
            isOneToOne: false
            referencedRelation: "marketing_adsets"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_adsets: {
        Row: {
          campaign_id: string
          created_at: string
          external_adset_id: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          external_adset_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          external_adset_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_adsets_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "marketing_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_campaigns: {
        Row: {
          ad_account_id: string
          created_at: string
          external_campaign_id: string | null
          id: string
          is_active: boolean
          name: string
          portfolio: string | null
          start_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_account_id: string
          created_at?: string
          external_campaign_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          portfolio?: string | null
          start_date?: string | null
          updated_at?: string
        }
        Update: {
          ad_account_id?: string
          created_at?: string
          external_campaign_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          portfolio?: string | null
          start_date?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_campaigns_ad_account_id_fkey"
            columns: ["ad_account_id"]
            isOneToOne: false
            referencedRelation: "marketing_ad_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_photos: {
        Row: {
          content_type: string | null
          created_at: string
          developer_id: string | null
          file_name: string
          id: string
          size: number | null
          storage_path: string
          uploaded_by: string | null
          uploaded_by_email: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          developer_id?: string | null
          file_name: string
          id?: string
          size?: number | null
          storage_path: string
          uploaded_by?: string | null
          uploaded_by_email?: string | null
          url: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          developer_id?: string | null
          file_name?: string
          id?: string
          size?: number | null
          storage_path?: string
          uploaded_by?: string | null
          uploaded_by_email?: string | null
          url?: string
        }
        Relationships: []
      }
      marketing_platforms: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: []
      }
      marketing_raw_metrics: {
        Row: {
          created_at: string
          error: string | null
          id: string
          processed: boolean
          processed_at: string | null
          project_id: string
          raw_payload: NonNullable<Json>
          sync_batch_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          processed?: boolean
          processed_at?: string | null
          project_id: string
          raw_payload: NonNullable<Json>
          sync_batch_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          processed?: boolean
          processed_at?: string | null
          project_id?: string
          raw_payload?: NonNullable<Json>
          sync_batch_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_raw_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_raw_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_raw_metrics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "marketing_raw_metrics_sync_batch_id_fkey"
            columns: ["sync_batch_id"]
            isOneToOne: false
            referencedRelation: "marketing_sync_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_sync_batches: {
        Row: {
          date_range_end: string
          date_range_start: string
          error_count: number | null
          error_message: string | null
          finished_at: string | null
          id: string
          platform_id: string | null
          project_id: string
          rows_received: number | null
          rows_upserted: number | null
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          date_range_end: string
          date_range_start: string
          error_count?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          platform_id?: string | null
          project_id: string
          rows_received?: number | null
          rows_upserted?: number | null
          started_at?: string
          status?: string
        }
        Update: {
          date_range_end?: string
          date_range_start?: string
          error_count?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          platform_id?: string | null
          project_id?: string
          rows_received?: number | null
          rows_upserted?: number | null
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketing_sync_batches_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "marketing_platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_sync_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_sync_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_sync_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      Metas: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          goal_type: string
          id: string
          period: string
          Proyecto_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details: NonNullable<Json>
          goal_type: string
          id?: string
          period: string
          Proyecto_id: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          goal_type?: string
          id?: string
          period?: string
          Proyecto_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "Metas_Proyecto_id_fkey"
            columns: ["Proyecto_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Metas_Proyecto_id_fkey"
            columns: ["Proyecto_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Metas_Proyecto_id_fkey"
            columns: ["Proyecto_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      operations: {
        Row: {
          advisor_id: string | null
          created_at: string | null
          details: Json | null
          id: string
          lead_id: string | null
          project_id: string
          time: string
          type: string | null
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          advisor_id?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          lead_id?: string | null
          project_id: string
          time?: string
          type?: string | null
          unit_id: string
        }
        Update: {
          advisor_id?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          lead_id?: string | null
          project_id?: string
          time?: string
          type?: string | null
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "operations_advisor_id_fkey"
            columns: ["advisor_id"]
            isOneToOne: false
            referencedRelation: "advisors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operations_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "operations_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      Origenes: {
        Row: {
          Categoria_id: string | null
          id: string
          Nombre: string
          Proyecto_id: string | null
          Referencia_plataforma_id: string | null
        }
        ComputedFields: never
        Insert: {
          Categoria_id?: string | null
          id?: string
          Nombre: string
          Proyecto_id?: string | null
          Referencia_plataforma_id?: string | null
        }
        Update: {
          Categoria_id?: string | null
          id?: string
          Nombre?: string
          Proyecto_id?: string | null
          Referencia_plataforma_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "Origenes_Categoria_id_fkey"
            columns: ["Categoria_id"]
            isOneToOne: false
            referencedRelation: "Categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Origenes_Proyecto_id_fkey"
            columns: ["Proyecto_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Origenes_Proyecto_id_fkey"
            columns: ["Proyecto_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Origenes_Proyecto_id_fkey"
            columns: ["Proyecto_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "Origenes_Referencia_plataforma_id_fkey"
            columns: ["Referencia_plataforma_id"]
            isOneToOne: false
            referencedRelation: "Referencias_plataformas"
            referencedColumns: ["id"]
          },
        ]
      }
      persons: {
        Row: {
          address: string | null
          cell: string | null
          city: string | null
          created_at: string
          id: string
          mail: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cell?: string | null
          city?: string | null
          created_at?: string
          id?: string
          mail?: string | null
          name?: string | null
        }
        Update: {
          address?: string | null
          cell?: string | null
          city?: string | null
          created_at?: string
          id?: string
          mail?: string | null
          name?: string | null
        }
        Relationships: []
      }
      project_zones: {
        Row: {
          id: string
          project_id: string
          zone_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          project_id: string
          zone_id: string
        }
        Update: {
          id?: string
          project_id?: string
          zone_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_zones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_zones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_zones_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "project_zones_zone_id_fkey"
            columns: ["zone_id"]
            isOneToOne: false
            referencedRelation: "zones"
            referencedColumns: ["id"]
          },
        ]
      }
      propuestas_claude: {
        Row: {
          actividad_id: string | null
          cita: string | null
          cliente_nombre: string | null
          contexto: string | null
          creado_en: string
          csa_nombre: string
          detalle: string | null
          documento_id: string | null
          documento_titulo: string | null
          documento_url: string | null
          editado_en: string | null
          editado_por: string | null
          estado: string
          flags: string[]
          huella: string
          id: string
          instancia_id: string | null
          metrica_exito: string | null
          motivo_descarte: string | null
          origen: string
          original: Json | null
          proyecto_id: string | null
          responsable_nombre: string | null
          responsable_rol: string | null
          resuelto_en: string | null
          resuelto_por: string | null
          reunion_fecha: string | null
          semana: string
          tipo: string
          titulo: string | null
          usuario_id: string
          vence: string | null
          vinculo: boolean
        }
        ComputedFields: never
        Insert: {
          actividad_id?: string | null
          cita?: string | null
          cliente_nombre?: string | null
          contexto?: string | null
          creado_en?: string
          csa_nombre: string
          detalle?: string | null
          documento_id?: string | null
          documento_titulo?: string | null
          documento_url?: string | null
          editado_en?: string | null
          editado_por?: string | null
          estado?: string
          flags?: string[]
          huella: string
          id?: string
          instancia_id?: string | null
          metrica_exito?: string | null
          motivo_descarte?: string | null
          origen?: string
          original?: Json | null
          proyecto_id?: string | null
          responsable_nombre?: string | null
          responsable_rol?: string | null
          resuelto_en?: string | null
          resuelto_por?: string | null
          reunion_fecha?: string | null
          semana: string
          tipo: string
          titulo?: string | null
          usuario_id: string
          vence?: string | null
          vinculo?: boolean
        }
        Update: {
          actividad_id?: string | null
          cita?: string | null
          cliente_nombre?: string | null
          contexto?: string | null
          creado_en?: string
          csa_nombre?: string
          detalle?: string | null
          documento_id?: string | null
          documento_titulo?: string | null
          documento_url?: string | null
          editado_en?: string | null
          editado_por?: string | null
          estado?: string
          flags?: string[]
          huella?: string
          id?: string
          instancia_id?: string | null
          metrica_exito?: string | null
          motivo_descarte?: string | null
          origen?: string
          original?: Json | null
          proyecto_id?: string | null
          responsable_nombre?: string | null
          responsable_rol?: string | null
          resuelto_en?: string | null
          resuelto_por?: string | null
          reunion_fecha?: string | null
          semana?: string
          tipo?: string
          titulo?: string | null
          usuario_id?: string
          vence?: string | null
          vinculo?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "propuestas_claude_actividad_id_fkey"
            columns: ["actividad_id"]
            isOneToOne: false
            referencedRelation: "actividades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_claude_instancia_id_fkey"
            columns: ["instancia_id"]
            isOneToOne: false
            referencedRelation: "rutina_instancias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_claude_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_claude_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_claude_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "propuestas_claude_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "consola_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      propuestas_corridas: {
        Row: {
          csa_nombre: string
          documentos: string[]
          ejecutado_en: string
          id: string
          nota: string | null
          notas_revisadas: number
          propuestas_nuevas: number
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          csa_nombre: string
          documentos?: string[]
          ejecutado_en?: string
          id?: string
          nota?: string | null
          notas_revisadas: number
          propuestas_nuevas: number
          usuario_id: string
        }
        Update: {
          csa_nombre?: string
          documentos?: string[]
          ejecutado_en?: string
          id?: string
          nota?: string | null
          notas_revisadas?: number
          propuestas_nuevas?: number
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "propuestas_corridas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "consola_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      Proyectos: {
        Row: {
          Desarrollador_id: string | null
          Detalles: Json | null
          id: string
          Nombre: string
        }
        ComputedFields: never
        Insert: {
          Desarrollador_id?: string | null
          Detalles?: Json | null
          id?: string
          Nombre: string
        }
        Update: {
          Desarrollador_id?: string | null
          Detalles?: Json | null
          id?: string
          Nombre?: string
        }
        Relationships: [
          {
            foreignKeyName: "Proyectos_Desarrollador_id_fkey"
            columns: ["Desarrollador_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Proyectos_Desarrollador_id_fkey"
            columns: ["Desarrollador_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Proyectos_Desarrollador_id_fkey"
            columns: ["Desarrollador_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      raw_lead_operations: {
        Row: {
          crm_created_at: string | null
          crm_status: string | null
          error: string | null
          id: string
          processed: boolean
          processed_at: string | null
          raw_lead_id: string | null
          sync_at: string
          sync_batch_id: string
        }
        ComputedFields: never
        Insert: {
          crm_created_at?: string | null
          crm_status?: string | null
          error?: string | null
          id?: string
          processed?: boolean
          processed_at?: string | null
          raw_lead_id?: string | null
          sync_at?: string
          sync_batch_id: string
        }
        Update: {
          crm_created_at?: string | null
          crm_status?: string | null
          error?: string | null
          id?: string
          processed?: boolean
          processed_at?: string | null
          raw_lead_id?: string | null
          sync_at?: string
          sync_batch_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "raw_lead_operations_raw_lead_id_fkey"
            columns: ["raw_lead_id"]
            isOneToOne: false
            referencedRelation: "raw_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "raw_lead_operations_sync_batch_id_fkey"
            columns: ["sync_batch_id"]
            isOneToOne: false
            referencedRelation: "sync_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      raw_leads: {
        Row: {
          crm_action: string
          crm_address: string | null
          crm_advisor: string | null
          crm_cell: string | null
          crm_city: string | null
          crm_created_at: string | null
          crm_current_stage: string | null
          crm_details: Json | null
          crm_detalle_origen: Json | null
          crm_fracccompra: string | null
          crm_fraccvisita: string | null
          crm_id: string
          crm_lider: string | null
          crm_mail: string | null
          crm_name: string | null
          crm_project: string
          crm_source: string | null
          crm_status: string | null
          crm_temperature: string | null
          error: string | null
          id: string
          processed: boolean
          processed_at: string | null
          sync_at: string
          sync_batch_id: string
        }
        ComputedFields: never
        Insert: {
          crm_action: string
          crm_address?: string | null
          crm_advisor?: string | null
          crm_cell?: string | null
          crm_city?: string | null
          crm_created_at?: string | null
          crm_current_stage?: string | null
          crm_details?: Json | null
          crm_detalle_origen?: Json | null
          crm_fracccompra?: string | null
          crm_fraccvisita?: string | null
          crm_id: string
          crm_lider?: string | null
          crm_mail?: string | null
          crm_name?: string | null
          crm_project: string
          crm_source?: string | null
          crm_status?: string | null
          crm_temperature?: string | null
          error?: string | null
          id?: string
          processed?: boolean
          processed_at?: string | null
          sync_at?: string
          sync_batch_id: string
        }
        Update: {
          crm_action?: string
          crm_address?: string | null
          crm_advisor?: string | null
          crm_cell?: string | null
          crm_city?: string | null
          crm_created_at?: string | null
          crm_current_stage?: string | null
          crm_details?: Json | null
          crm_detalle_origen?: Json | null
          crm_fracccompra?: string | null
          crm_fraccvisita?: string | null
          crm_id?: string
          crm_lider?: string | null
          crm_mail?: string | null
          crm_name?: string | null
          crm_project?: string
          crm_source?: string | null
          crm_status?: string | null
          crm_temperature?: string | null
          error?: string | null
          id?: string
          processed?: boolean
          processed_at?: string | null
          sync_at?: string
          sync_batch_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "raw_leads_sync_batch_id_fkey"
            columns: ["sync_batch_id"]
            isOneToOne: false
            referencedRelation: "sync_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      Referencias_plataformas: {
        Row: {
          id: string
          Nombre: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          Nombre: string
        }
        Update: {
          id?: string
          Nombre?: string
        }
        Relationships: []
      }
      reglas_escalamiento: {
        Row: {
          activo: boolean
          clave: string
          creado_en: string
          descripcion: string
          metricas_aplicables: string[]
          semanas_umbral: number
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          clave: string
          creado_en?: string
          descripcion: string
          metricas_aplicables: string[]
          semanas_umbral: number
        }
        Update: {
          activo?: boolean
          clave?: string
          creado_en?: string
          descripcion?: string
          metricas_aplicables?: string[]
          semanas_umbral?: number
        }
        Relationships: []
      }
      report_types: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          service: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          service: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          service?: string
        }
        Relationships: []
      }
      responsables: {
        Row: {
          activo: boolean
          creado_en: string
          email: string | null
          id: string
          nombre: string
          organizacion: string | null
          puesto: string | null
          telefono: string | null
          tipo: string
          usuario_id: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          creado_en?: string
          email?: string | null
          id?: string
          nombre: string
          organizacion?: string | null
          puesto?: string | null
          telefono?: string | null
          tipo: string
          usuario_id?: string | null
        }
        Update: {
          activo?: boolean
          creado_en?: string
          email?: string | null
          id?: string
          nombre?: string
          organizacion?: string | null
          puesto?: string | null
          telefono?: string | null
          tipo?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      rutina_catalogo: {
        Row: {
          activo: boolean
          cadencia: string
          clave: string
          creado_en: string
          dia_sugerido: string | null
          eliminado_en: string | null
          eliminado_por: string | null
          id: string
          nombre: string
          notas: string | null
          orden: number
          para_todos: boolean
          requiere_evidencia: boolean
          rol: string
          unidad: string
          vigente_desde: string | null
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          cadencia: string
          clave: string
          creado_en?: string
          dia_sugerido?: string | null
          eliminado_en?: string | null
          eliminado_por?: string | null
          id?: string
          nombre: string
          notas?: string | null
          orden?: number
          para_todos?: boolean
          requiere_evidencia?: boolean
          rol?: string
          unidad: string
          vigente_desde?: string | null
        }
        Update: {
          activo?: boolean
          cadencia?: string
          clave?: string
          creado_en?: string
          dia_sugerido?: string | null
          eliminado_en?: string | null
          eliminado_por?: string | null
          id?: string
          nombre?: string
          notas?: string | null
          orden?: number
          para_todos?: boolean
          requiere_evidencia?: boolean
          rol?: string
          unidad?: string
          vigente_desde?: string | null
        }
        Relationships: []
      }
      rutina_catalogo_cambios: {
        Row: {
          accion: string
          catalogo_id: string
          desde_semana: string
          en: string
          id: string
          motivo: string
          por: string
        }
        ComputedFields: never
        Insert: {
          accion: string
          catalogo_id: string
          desde_semana: string
          en?: string
          id?: string
          motivo: string
          por: string
        }
        Update: {
          accion?: string
          catalogo_id?: string
          desde_semana?: string
          en?: string
          id?: string
          motivo?: string
          por?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutina_catalogo_cambios_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "rutina_catalogo"
            referencedColumns: ["id"]
          },
        ]
      }
      rutina_catalogo_csas: {
        Row: {
          activo: boolean
          baja_en: string | null
          baja_motivo: string | null
          baja_por: string | null
          catalogo_id: string
          creado_en: string
          creado_por: string
          desde_semana: string
          id: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          baja_en?: string | null
          baja_motivo?: string | null
          baja_por?: string | null
          catalogo_id: string
          creado_en?: string
          creado_por: string
          desde_semana: string
          id?: string
          usuario_id: string
        }
        Update: {
          activo?: boolean
          baja_en?: string | null
          baja_motivo?: string | null
          baja_por?: string | null
          catalogo_id?: string
          creado_en?: string
          creado_por?: string
          desde_semana?: string
          id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutina_catalogo_csas_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "rutina_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_catalogo_csas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "consola_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      rutina_config: {
        Row: {
          activo: boolean
          baja_en: string | null
          baja_motivo: string | null
          baja_por: string | null
          cadencia: string
          catalogo_id: string
          creado_en: string
          creado_por: string
          desarrollador_id: string | null
          desde_semana: string
          etiqueta: string | null
          id: string
          motivo: string | null
          proyecto_ids: string[] | null
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          baja_en?: string | null
          baja_motivo?: string | null
          baja_por?: string | null
          cadencia: string
          catalogo_id: string
          creado_en?: string
          creado_por: string
          desarrollador_id?: string | null
          desde_semana: string
          etiqueta?: string | null
          id?: string
          motivo?: string | null
          proyecto_ids?: string[] | null
          usuario_id: string
        }
        Update: {
          activo?: boolean
          baja_en?: string | null
          baja_motivo?: string | null
          baja_por?: string | null
          cadencia?: string
          catalogo_id?: string
          creado_en?: string
          creado_por?: string
          desarrollador_id?: string | null
          desde_semana?: string
          etiqueta?: string | null
          id?: string
          motivo?: string | null
          proyecto_ids?: string[] | null
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutina_config_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "rutina_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_config_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_config_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_config_desarrollador_id_fkey"
            columns: ["desarrollador_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
          {
            foreignKeyName: "rutina_config_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "consola_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      rutina_instancias: {
        Row: {
          catalogo_id: string
          cliente_nombre: string | null
          config_id: string | null
          contraparte_nombre: string | null
          creado_en: string
          csa_nombre: string
          dias: Json | null
          disparador: string | null
          estatus: string
          evidencia_url: string | null
          fecha_objetivo: string | null
          grabacion_url: string | null
          hecha_en: string | null
          id: string
          justificacion: string | null
          motivo_creacion: string | null
          motivo_salto: string | null
          ocurrencia: number
          proyecto_id: string | null
          proyecto_ids: string[] | null
          proyecto_nombre: string | null
          semana: string
          sin_hallazgos: boolean
          takeaways: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          catalogo_id: string
          cliente_nombre?: string | null
          config_id?: string | null
          contraparte_nombre?: string | null
          creado_en?: string
          csa_nombre: string
          dias?: Json | null
          disparador?: string | null
          estatus?: string
          evidencia_url?: string | null
          fecha_objetivo?: string | null
          grabacion_url?: string | null
          hecha_en?: string | null
          id?: string
          justificacion?: string | null
          motivo_creacion?: string | null
          motivo_salto?: string | null
          ocurrencia?: number
          proyecto_id?: string | null
          proyecto_ids?: string[] | null
          proyecto_nombre?: string | null
          semana: string
          sin_hallazgos?: boolean
          takeaways?: NonNullable<Json>
        }
        Update: {
          catalogo_id?: string
          cliente_nombre?: string | null
          config_id?: string | null
          contraparte_nombre?: string | null
          creado_en?: string
          csa_nombre?: string
          dias?: Json | null
          disparador?: string | null
          estatus?: string
          evidencia_url?: string | null
          fecha_objetivo?: string | null
          grabacion_url?: string | null
          hecha_en?: string | null
          id?: string
          justificacion?: string | null
          motivo_creacion?: string | null
          motivo_salto?: string | null
          ocurrencia?: number
          proyecto_id?: string | null
          proyecto_ids?: string[] | null
          proyecto_nombre?: string | null
          semana?: string
          sin_hallazgos?: boolean
          takeaways?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "rutina_instancias_catalogo_id_fkey"
            columns: ["catalogo_id"]
            isOneToOne: false
            referencedRelation: "rutina_catalogo"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_instancias_config_id_fkey"
            columns: ["config_id"]
            isOneToOne: false
            referencedRelation: "rutina_config"
            referencedColumns: ["id"]
          },
        ]
      }
      rutina_proyectos_ajustes: {
        Row: {
          activo: boolean
          creado_en: string
          creado_por: string
          id: string
          motivo: string
          proyecto_id: string
          tipo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          creado_en?: string
          creado_por?: string
          id?: string
          motivo: string
          proyecto_id: string
          tipo?: string
          usuario_id: string
        }
        Update: {
          activo?: boolean
          creado_en?: string
          creado_por?: string
          id?: string
          motivo?: string
          proyecto_id?: string
          tipo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rutina_proyectos_excluidos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_proyectos_excluidos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rutina_proyectos_excluidos_proyecto_id_fkey"
            columns: ["proyecto_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "rutina_proyectos_excluidos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "consola_usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      schedules: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          day_of_month: number | null
          day_of_week: number | null
          developer_group_id: string | null
          developer_id: string
          end_date: string | null
          frequency: string
          hour: number
          id: string
          next_run: string | null
          recipients: NonNullable<Json>
          report_type_id: string
          start_date: string
          sub_project_id: string | null
          timezone: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          day_of_month?: number | null
          day_of_week?: number | null
          developer_group_id?: string | null
          developer_id: string
          end_date?: string | null
          frequency: string
          hour?: number
          id?: string
          next_run?: string | null
          recipients: NonNullable<Json>
          report_type_id: string
          start_date?: string
          sub_project_id?: string | null
          timezone?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          day_of_month?: number | null
          day_of_week?: number | null
          developer_group_id?: string | null
          developer_id?: string
          end_date?: string | null
          frequency?: string
          hour?: number
          id?: string
          next_run?: string | null
          recipients?: NonNullable<Json>
          report_type_id?: string
          start_date?: string
          sub_project_id?: string | null
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedules_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_developer_group_id_fkey"
            columns: ["developer_group_id"]
            isOneToOne: false
            referencedRelation: "developer_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_developer_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
          {
            foreignKeyName: "schedules_report_type_id_fkey"
            columns: ["report_type_id"]
            isOneToOne: false
            referencedRelation: "report_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_sub_project_id_fkey"
            columns: ["sub_project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      self_service_allowed_emails: {
        Row: {
          created_at: string | null
          email: string
          note: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          note?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          note?: string | null
        }
        Relationships: []
      }
      semaforo_reglas: {
        Row: {
          ambito: string
          color: string
          condicion_extra: string | null
          descripcion: string
          id: string
          orden: number
          umbral_max: number | null
          umbral_min: number | null
        }
        ComputedFields: never
        Insert: {
          ambito: string
          color: string
          condicion_extra?: string | null
          descripcion: string
          id?: string
          orden?: number
          umbral_max?: number | null
          umbral_min?: number | null
        }
        Update: {
          ambito?: string
          color?: string
          condicion_extra?: string | null
          descripcion?: string
          id?: string
          orden?: number
          umbral_max?: number | null
          umbral_min?: number | null
        }
        Relationships: []
      }
      semaforo_semanal: {
        Row: {
          capturado_por: string | null
          cliente_nombre: string | null
          color: string
          creado_en: string
          csa_nombre: string | null
          fuente: string
          id: string
          metrica: string
          notas: string | null
          pct_cumplimiento: number | null
          proyecto_id: string | null
          proyecto_nombre: string
          semana: string
          valor_plan: number | null
          valor_real: number | null
        }
        ComputedFields: never
        Insert: {
          capturado_por?: string | null
          cliente_nombre?: string | null
          color: string
          creado_en?: string
          csa_nombre?: string | null
          fuente?: string
          id?: string
          metrica: string
          notas?: string | null
          pct_cumplimiento?: number | null
          proyecto_id?: string | null
          proyecto_nombre: string
          semana: string
          valor_plan?: number | null
          valor_real?: number | null
        }
        Update: {
          capturado_por?: string | null
          cliente_nombre?: string | null
          color?: string
          creado_en?: string
          csa_nombre?: string | null
          fuente?: string
          id?: string
          metrica?: string
          notas?: string | null
          pct_cumplimiento?: number | null
          proyecto_id?: string | null
          proyecto_nombre?: string
          semana?: string
          valor_plan?: number | null
          valor_real?: number | null
        }
        Relationships: []
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        ComputedFields: never
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
      sync_batches: {
        Row: {
          error_count: number | null
          finished_at: string | null
          id: string
          leads_deleted: number | null
          leads_inserted: number | null
          leads_received: number | null
          leads_updated: number | null
          project_id: string
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          error_count?: number | null
          finished_at?: string | null
          id?: string
          leads_deleted?: number | null
          leads_inserted?: number | null
          leads_received?: number | null
          leads_updated?: number | null
          project_id: string
          started_at?: string
          status?: string
        }
        Update: {
          error_count?: number | null
          finished_at?: string | null
          id?: string
          leads_deleted?: number | null
          leads_inserted?: number | null
          leads_received?: number | null
          leads_updated?: number | null
          project_id?: string
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sync_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sync_batches_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      unit_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          changes: NonNullable<Json>
          id: string
          project_id: string
          unit_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          changes: NonNullable<Json>
          id?: string
          project_id: string
          unit_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          changes?: NonNullable<Json>
          id?: string
          project_id?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "unit_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "unit_history_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
          {
            foreignKeyName: "unit_history_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          bathrooms: number | null
          bedrooms: number | null
          changed_by: string | null
          characteristics: Json | null
          created_at: string
          id: string
          level: number | null
          price: number | null
          price_false: number | null
          project_id: string
          stage: string | null
          status: string | null
          total_area: number | null
          typology: string | null
          unit_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bathrooms?: number | null
          bedrooms?: number | null
          changed_by?: string | null
          characteristics?: Json | null
          created_at?: string
          id?: string
          level?: number | null
          price?: number | null
          price_false?: number | null
          project_id: string
          stage?: string | null
          status?: string | null
          total_area?: number | null
          typology?: string | null
          unit_number?: string | null
          updated_at?: string
        }
        Update: {
          bathrooms?: number | null
          bedrooms?: number | null
          changed_by?: string | null
          characteristics?: Json | null
          created_at?: string
          id?: string
          level?: number | null
          price?: number | null
          price_false?: number | null
          project_id?: string
          stage?: string | null
          status?: string | null
          total_area?: number | null
          typology?: string | null
          unit_number?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "Proyectos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "sub_projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["proyecto_id"]
          },
        ]
      }
      users: {
        Row: {
          auth_id: string | null
          avatar_url: string | null
          classification: Json | null
          created_at: string
          email: string | null
          email_verified: boolean
          id: string
          is_active: boolean
          last_login_at: string | null
          name: string
          role_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_id?: string | null
          avatar_url?: string | null
          classification?: Json | null
          created_at?: string
          email?: string | null
          email_verified?: boolean
          id?: string
          is_active?: boolean
          last_login_at?: string | null
          name: string
          role_id?: number | null
          updated_at?: string
        }
        Update: {
          auth_id?: string | null
          avatar_url?: string | null
          classification?: Json | null
          created_at?: string
          email?: string | null
          email_verified?: boolean
          id?: string
          is_active?: boolean
          last_login_at?: string | null
          name?: string
          role_id?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      zones: {
        Row: {
          address: string | null
          centroid: unknown
          city: string | null
          country: string | null
          created_at: string
          id: string
          name: string
          polygon: unknown
          state: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          centroid?: unknown
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          name: string
          polygon: unknown
          state?: string | null
        }
        Update: {
          address?: string | null
          centroid?: unknown
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          name?: string
          polygon?: unknown
          state?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      developers: {
        Row: {
          active: boolean | null
          created_at: string | null
          id: string | null
          name: string | null
          script_arg: string | null
          spreadsheet_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: never
          created_at?: never
          id?: string | null
          name?: string | null
          script_arg?: never
          spreadsheet_id?: never
        }
        Update: {
          active?: never
          created_at?: never
          id?: string | null
          name?: string | null
          script_arg?: never
          spreadsheet_id?: never
        }
        Relationships: []
      }
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        ComputedFields: never
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
      sub_projects: {
        Row: {
          created_at: string | null
          developer_id: string | null
          id: string | null
          name: string | null
          spreadsheet_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: never
          developer_id?: string | null
          id?: string | null
          name?: string | null
          spreadsheet_id?: never
        }
        Update: {
          created_at?: never
          developer_id?: string | null
          id?: string | null
          name?: string | null
          spreadsheet_id?: never
        }
        Relationships: [
          {
            foreignKeyName: "Proyectos_Desarrollador_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "Desarrolladores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Proyectos_Desarrollador_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "developers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "Proyectos_Desarrollador_id_fkey"
            columns: ["developer_id"]
            isOneToOne: false
            referencedRelation: "v_portafolio_funnel"
            referencedColumns: ["desarrollador_id"]
          },
        ]
      }
      v_escalamientos_detectados: {
        Row: {
          cliente_nombre: string | null
          csa_nombre: string | null
          desde: string | null
          hasta: string | null
          metrica: string | null
          proyecto_nombre: string | null
          regla_clave: string | null
          semanas_en_rojo: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_funnel_semanas: {
        Row: {
          lunes: string | null
          metrica: string | null
          proyecto_id: string | null
          real: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_portafolio_funnel: {
        Row: {
          apartados_mes: number | null
          apartados_semana: number | null
          cliente_nombre: string | null
          desarrollador_id: string | null
          hoy: string | null
          leads_mes: number | null
          leads_semana: number | null
          meta_details: Json | null
          meta_period: string | null
          proyecto_id: string | null
          proyecto_nombre: string | null
          semana_inicio: string | null
          ventas_mes: number | null
          ventas_semana: number | null
          visitas_mes: number | null
          visitas_semana: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_portafolio_semana: {
        Row: {
          actividades_vencidas: number | null
          cliente_nombre: string | null
          csa_nombre: string | null
          detalle: string | null
          escalamientos_abiertos: number | null
          metricas_amarillas: number | null
          metricas_rojas: number | null
          metricas_verdes: number | null
          proyecto_nombre: string | null
          semana: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_scripts_pgsql_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ""?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      addauth: { Args: { "": string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      consola_es_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      consola_mis_clientes: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      consola_rol: { Args: Record<PropertyKey, never>; Returns: string }
      consolas_aceptar_propuesta: {
        Args: {
          p_detalle?: string
          p_id: string
          p_metrica_exito?: string
          p_proyecto_id?: string
          p_responsable_id?: string
          p_responsable_rol?: string
          p_titulo?: string
          p_vence?: string
        }
        Returns: string
      }
      consolas_cartera_csas: {
        Args: Record<PropertyKey, never>
        Returns: {
          cliente_nombre: string
          csa_nombre: string
          desarrollador_id: string
          proyecto_id: string
          proyecto_nombre: string
          usuario_id: string
        }[]
      }
      consolas_catalogo_agregar: {
        Args: {
          p_cadencia: string
          p_despues_de?: string
          p_dia_sugerido?: string
          p_motivo: string
          p_nombre: string
          p_notas?: string
          p_requiere_evidencia?: boolean
          p_unidad: string
          p_usuario_ids?: string[]
        }
        Returns: Json
      }
      consolas_catalogo_alcance: {
        Args: {
          p_catalogo_id: string
          p_motivo: string
          p_usuario_ids: string[]
        }
        Returns: Json
      }
      consolas_catalogo_eliminar: {
        Args: { p_catalogo_id: string; p_motivo: string }
        Returns: Json
      }
      consolas_catalogo_reactivar: {
        Args: { p_catalogo_id: string; p_motivo: string }
        Returns: Json
      }
      consolas_catalogo_retirar: {
        Args: { p_catalogo_id: string; p_motivo: string }
        Returns: Json
      }
      consolas_config_cartera: {
        Args: { p_usuario_id: string }
        Returns: {
          cliente_nombre: string
          desarrollador_id: string
          proyecto_id: string
          proyecto_nombre: string
        }[]
      }
      consolas_config_devolver_a_csa: {
        Args: { p_catalogo_id: string; p_motivo?: string; p_usuario_id: string }
        Returns: Json
      }
      consolas_config_guardar: {
        Args: {
          p_catalogo_id: string
          p_desarrollador_id: string
          p_motivo?: string
          p_reuniones: Json
          p_usuario_id: string
        }
        Returns: Json
      }
      consolas_config_plan: {
        Args: { p_semana?: string; p_usuario_id: string }
        Returns: {
          cadencia: string
          cadencia_catalogo: string
          catalogo_id: string
          clave: string
          cliente_nombre: string
          config_id: string
          configurado_en: string
          configurado_por: string
          desarrollador_id: string
          desde_semana: string
          dia_sugerido: string
          etiqueta: string
          motivo: string
          nombre: string
          orden: number
          origen: string
          proyecto_id: string
          proyecto_ids: string[]
          proyecto_nombres: string[]
          quitada_del_csa: boolean
          se_genera: boolean
          semana: string
          unidad: string
        }[]
      }
      consolas_config_quitar_de_csa: {
        Args: { p_catalogo_id: string; p_motivo: string; p_usuario_id: string }
        Returns: Json
      }
      consolas_crear_por_evento: {
        Args: {
          p_catalogo_id: string
          p_cliente_nombre?: string
          p_disparador: string
          p_motivo: string
          p_proyecto_id?: string
        }
        Returns: Json
      }
      consolas_csa_de_sesion: {
        Args: Record<PropertyKey, never>
        Returns: Record<string, unknown>
      }
      consolas_descartar_propuesta: {
        Args: { p_id: string; p_motivo: string }
        Returns: undefined
      }
      consolas_detectar_escalamientos: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      consolas_director_de_sesion: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      consolas_editar_propuesta: {
        Args: { p_cambios: Json; p_id: string }
        Returns: undefined
      }
      consolas_estadisticas: {
        Args: { p_semana?: string }
        Returns: {
          compromisos_a_tiempo: number
          compromisos_vencen: number
          csa_nombre: string
          en_curso: boolean
          es_prueba: boolean
          proyectos: number
          rutina_hechas: number
          rutina_saltadas: number
          rutina_total: number
          semana: string
          vencidos_sin_gestion: number
        }[]
      }
      consolas_evidencia_de_nota: {
        Args: { p_documento_id: string; p_instancia_id: string }
        Returns: string
      }
      consolas_generar_semana: { Args: { p_semana?: string }; Returns: number }
      consolas_mcp_mi_rutina: {
        Args: { p_semana?: string }
        Returns: {
          actividades_derivadas: number
          clave: string
          cliente_nombre: string
          disparador: string
          estatus: string
          instancia_id: string
          motivo_creacion: string
          nombre: string
          notas_del_catalogo: string
          proyecto_id: string
          proyecto_nombre: string
          proyectos_cubiertos: string[]
          semana: string
          tiene_evidencia: boolean
          unidad: string
        }[]
      }
      consolas_mcp_mis_pendientes: {
        Args: Record<PropertyKey, never>
        Returns: {
          cliente_nombre: string
          espera_nota: boolean
          estado: string
          id: string
          nota: string
          origen: string
          proyecto_nombre: string
          responsable_rol: string
          reunion_fecha: string
          titulo: string
          vence: string
        }[]
      }
      consolas_mcp_notas_revisadas: {
        Args: { p_dias?: number }
        Returns: {
          documento_id: string
        }[]
      }
      consolas_mcp_proponer: { Args: { p_propuestas: Json }; Returns: Json }
      consolas_mcp_proponer_sin_nota: {
        Args: { p_propuestas: Json }
        Returns: Json
      }
      consolas_mcp_registrar_corrida: {
        Args: {
          p_documentos?: string[]
          p_nota?: string
          p_notas_revisadas: number
          p_propuestas_nuevas: number
        }
        Returns: string
      }
      consolas_mcp_vincular_nota: {
        Args: {
          p_documento_id: string
          p_documento_titulo?: string
          p_documento_url: string
          p_propuesta_ids: string[]
          p_reunion_fecha?: string
        }
        Returns: Json
      }
      consolas_mis_proyectos: {
        Args: Record<PropertyKey, never>
        Returns: {
          cliente_nombre: string
          proyecto_id: string
          proyecto_nombre: string
        }[]
      }
      consolas_proyectos_de_csa: {
        Args: { p_csa_nombre: string; p_usuario_id: string }
        Returns: {
          cliente_nombre: string
          proyecto_id: string
          proyecto_nombre: string
        }[]
      }
      consolas_rutina_plan: {
        Args: { p_semana: string }
        Returns: {
          cadencia: string
          cadencia_catalogo: string
          catalogo_id: string
          cliente_nombre: string
          config_id: string
          csa_nombre: string
          desarrollador_id: string
          proyecto_id: string
          proyecto_ids: string[]
          proyecto_nombre: string
          toca: boolean
          unidad: string
          usuario_id: string
        }[]
      }
      consolas_semana_actual: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      consolas_uid: { Args: Record<PropertyKey, never>; Returns: string }
      disablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      enablelongtransactions: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      fn_get_or_create_advisor: {
        Args: { p_name: string; p_project_id: string; p_role: string }
        Returns: string
      }
      fn_get_or_create_origen: {
        Args: { p_name: string; p_project_id: string }
        Returns: string
      }
      fn_get_or_create_person: {
        Args: {
          p_address: string
          p_cell: string
          p_city: string
          p_mail: string
          p_name: string
        }
        Returns: string
      }
      fn_get_or_create_user: { Args: { p_name: string }; Returns: string }
      fn_safe_timestamp: { Args: { p_value: string }; Returns: string }
      geometry: { Args: { "": string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { "": string }; Returns: unknown }
      get_meta_ads_last_status: {
        Args: { p_before: string; p_external_ad_ids: string[] }
        Returns: {
          ad_status: string
          external_ad_id: string
          status_date: string
        }[]
      }
      gettransactionid: { Args: Record<PropertyKey, never>; Returns: unknown }
      longtransactionsenabled: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      mcp_es_oauth: { Args: Record<PropertyKey, never>; Returns: boolean }
      mis_proyectos_asignados: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_full_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_geos_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_revision: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_lib_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_libjson_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_liblwgeom_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libprotobuf_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_libxml_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_proj_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_build_date: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_installed: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_scripts_released: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      postgis_svn_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: Record<PropertyKey, never>; Returns: string }
      postgis_wagyu_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      process_marketing_raw_metrics: {
        Args: { p_batch_id?: string; p_limit?: number }
        Returns: {
          error_count: number
          processed_count: number
        }[]
      }
      process_raw_lead_operations: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      process_raw_leads: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      run_daily_lead_sync: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { "": string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_astext: { Args: { "": string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { "": string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { "": string }; Returns: unknown }
      st_geographyfromtext: { Args: { "": string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { "": string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { "": string }; Returns: unknown }
      st_geomfromewkt: { Args: { "": string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": string }; Returns: unknown }
      st_geomfromgml: { Args: { "": string }; Returns: unknown }
      st_geomfromkml: { Args: { "": string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { "": string }; Returns: unknown }
      st_gmltosql: { Args: { "": string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database["public"]["CompositeTypes"]["valid_detail"]
        SetofOptions: {
          from: "*"
          to: "valid_detail"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { "": string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { "": string }; Returns: unknown }
      st_mpointfromtext: { Args: { "": string }; Returns: unknown }
      st_mpolyfromtext: { Args: { "": string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { "": string }; Returns: unknown }
      st_multipointfromtext: { Args: { "": string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { "": string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { "": string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { "": string }; Returns: unknown }
      st_polygonfromtext: { Args: { "": string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        | { Args: { geog: unknown }; Returns: number }
        | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { "": string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      unlockrows: { Args: { "": string }; Returns: number }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
