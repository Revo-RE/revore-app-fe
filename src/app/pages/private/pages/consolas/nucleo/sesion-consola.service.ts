import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from '@revore/services/supabase.service';
import { UsuariosRepo } from '../datos/usuarios.repo';
import { CalendarioRepo } from '../datos/calendario.repo';
import { CSA_PRUEBA, type PerfilConsola } from './tipos';
import type { ErrorConsola } from './errores';

/** Por qué alguien entra o no a las consolas. Es experiencia de uso: la autorización la hace RLS. */
export type EstadoAcceso =
  | { tipo: 'ok'; perfil: PerfilConsola }
  | { tipo: 'sin_sesion' }
  | { tipo: 'sin_alta' }
  | { tipo: 'inactivo' }
  | { tipo: 'cliente' }
  | { tipo: 'error'; error: ErrorConsola };

export type MotivoSinAcceso = Exclude<EstadoAcceso['tipo'], 'ok'>;

/**
 * Perfil de consola del usuario conectado (su fila de `consola_usuarios`) y la
 * semana en curso según la base. Se limpia cuando cambia el usuario o cierra sesión.
 */
@Injectable({ providedIn: 'root' })
export class SesionConsolaService {
  private readonly auth = inject(SupabaseService).db.auth;
  private readonly usuarios = inject(UsuariosRepo);
  private readonly calendario = inject(CalendarioRepo);

  readonly perfil = signal<PerfilConsola | null>(null);
  /** Correo de la sesión de Supabase, aunque no tenga fila en el directorio. */
  readonly correo = signal<string | null>(null);
  /** Error de la última verificación de acceso, para la pantalla "sin acceso". */
  readonly errorAcceso = signal<ErrorConsola | null>(null);

  readonly semanaActual = signal<string | null>(null);
  readonly errorSemana = signal<ErrorConsola | null>(null);

  readonly esDirector = computed(() => this.perfil()?.rol === 'director');
  readonly esPrueba = computed(() => this.perfil()?.csa_nombre === CSA_PRUEBA);

  private enCurso: Promise<EstadoAcceso> | null = null;

  constructor() {
    // Solo limpia estado: no llama a Supabase dentro del callback.
    this.auth.onAuthStateChange((evento, sesion) => {
      const usuarioId = sesion?.user?.id ?? null;
      const actual = this.perfil();
      if (evento === 'SIGNED_OUT' || (actual && actual.id !== usuarioId)) this.limpiar();
    });
  }

  /** Verifica sesión y fila propia. Las llamadas simultáneas comparten la misma consulta. */
  cargar(): Promise<EstadoAcceso> {
    this.enCurso ??= this.verificar().finally(() => (this.enCurso = null));
    return this.enCurso;
  }

  private async verificar(): Promise<EstadoAcceso> {
    const { data, error } = await this.auth.getSession();
    const usuario = data.session?.user;
    if (error || !usuario) {
      this.limpiar();
      return { tipo: 'sin_sesion' };
    }
    const actual = this.perfil();
    if (actual && actual.id === usuario.id) return { tipo: 'ok', perfil: actual };

    // Usuario nuevo o sin perfil en caché: nada del anterior debe quedar.
    this.limpiar();
    this.errorAcceso.set(null);
    this.correo.set(usuario.email ?? null);

    const r = await this.usuarios.miPerfil(usuario.id);
    if (!r.ok) {
      if (r.error.tipo === 'sesion') return { tipo: 'sin_sesion' };
      this.errorAcceso.set(r.error);
      return { tipo: 'error', error: r.error };
    }
    const perfil = r.datos;
    if (!perfil) return { tipo: 'sin_alta' };
    if (!perfil.activo) return { tipo: 'inactivo' };
    // v1: todavía no hay consola del cliente.
    if (perfil.rol === 'cliente') return { tipo: 'cliente' };

    this.perfil.set(perfil);
    void this.cargarSemanaActual();
    return { tipo: 'ok', perfil };
  }

  async cargarSemanaActual(): Promise<void> {
    this.errorSemana.set(null);
    const r = await this.calendario.semanaActual();
    if (r.ok) this.semanaActual.set(r.datos);
    else this.errorSemana.set(r.error);
  }

  private limpiar(): void {
    this.perfil.set(null);
    this.correo.set(null);
    this.semanaActual.set(null);
    this.errorSemana.set(null);
  }
}
