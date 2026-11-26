import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { SesionConsolaService } from '../nucleo/sesion-consola.service';
import { UsuariosRepo } from '../datos/usuarios.repo';
import { RutinaRepo, type ProyectoDelCsa } from '../datos/rutina.repo';
import type { ErrorConsola } from '../nucleo/errores';
import { CSA_PRUEBA } from '../nucleo/tipos';
import { csasVisibles, esDueno, resolverCsa } from '../nucleo/csa';

/**
 * De quién es la consola que se está viendo. Un CSA ve la suya; el director
 * elige un CSA con `?csa=` (sin PRUEBA por omisión) y mira en solo lectura.
 * Se provee por pantalla (`providers: [VistaCsaService]`).
 */
@Injectable()
export class VistaCsaService {
  private readonly sesion = inject(SesionConsolaService);
  private readonly usuarios = inject(UsuariosRepo);
  private readonly rutina = inject(RutinaRepo);
  private readonly router = inject(Router);
  readonly parametros = toSignal(inject(ActivatedRoute).queryParamMap);

  private readonly csasTodos = signal<string[]>([]);
  readonly errorCsas = signal<ErrorConsola | null>(null);
  readonly incluirPrueba = signal(false);

  private readonly csaPedido = computed(() => this.parametros()?.get('csa') ?? null);
  readonly csasEnLista = computed(() =>
    csasVisibles(this.csasTodos(), this.incluirPrueba() || this.csaPedido() === CSA_PRUEBA),
  );
  readonly csa = computed(() =>
    resolverCsa(this.sesion.perfil(), this.csaPedido(), this.csasTodos(), this.csasEnLista()),
  );
  readonly pruebaVisible = computed(() => this.incluirPrueba() || this.csa() === CSA_PRUEBA);
  /** El usuario es el CSA dueño de lo que ve: solo así se escribe. */
  readonly esDueno = computed(() => esDueno(this.sesion.perfil(), this.csa()));

  /**
   * Proyectos que se ofrecen al crear una actividad: los del CSA dueño en su
   * rutina de la semana en curso. El CSA de prueba no tiene: nunca toca proyectos
   * reales. Si la consulta falla, la lista queda vacía ("Ninguno").
   */
  readonly proyectos = signal<ProyectoDelCsa[]>([]);

  constructor() {
    if (this.sesion.esDirector()) void this.cargarCsas();
    effect(() => {
      const semanaActual = this.sesion.semanaActual();
      const csa = this.csa();
      const dueno = this.esDueno();
      untracked(() => void this.cargarProyectos(semanaActual, csa, dueno));
    });
  }

  private async cargarProyectos(semanaActual: string | null, csa: string | null, dueno: boolean): Promise<void> {
    this.proyectos.set([]);
    if (!semanaActual || !csa || !dueno || csa === CSA_PRUEBA) return;
    const r = await this.rutina.proyectosDeSemana(semanaActual, csa);
    if (r.ok) this.proyectos.set(r.datos);
  }

  async cargarCsas(): Promise<void> {
    this.errorCsas.set(null);
    const r = await this.usuarios.csasActivos();
    if (r.ok) this.csasTodos.set(r.datos);
    else this.errorCsas.set(r.error);
  }

  elegir(csa: string): void {
    this.navegar({ csa: csa || null });
  }

  alternarPrueba(incluir: boolean): void {
    this.incluirPrueba.set(incluir);
    if (!incluir && this.csa() === CSA_PRUEBA) this.navegar({ csa: null });
  }

  navegar(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }
}
