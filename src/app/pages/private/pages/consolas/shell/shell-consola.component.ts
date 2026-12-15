import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, effect, inject, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SesionConsolaService } from '../nucleo/sesion-consola.service';
import { PropuestasPendientesService } from '../compartido/propuestas-pendientes.service';
import { ETIQUETA_ROL } from '../nucleo/tipos';
import { etiquetaRango } from '../nucleo/semana';
import { NAV_CONSOLA, parametrosDePestana } from './navegacion';

/**
 * Marco de todas las pantallas de consola: encabezado (consola, persona,
 * semana en curso), aviso de PRUEBA y pestañas. Carga los estilos de marca
 * una sola vez (ViewEncapsulation.None, todo bajo `.consola`).
 */
@Component({
  selector: 'app-shell-consola',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell-consola.component.html',
  styleUrl: './shell-consola.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellConsolaComponent {
  private readonly sesion = inject(SesionConsolaService);

  protected readonly perfil = this.sesion.perfil;
  protected readonly esPrueba = this.sesion.esPrueba;
  protected readonly semana = this.sesion.semanaActual;
  protected readonly errorSemana = this.sesion.errorSemana;
  protected readonly etiquetaRol = ETIQUETA_ROL;

  protected readonly rango = computed(() => {
    const semana = this.semana();
    return semana ? etiquetaRango(semana) : '';
  });

  protected readonly titulo = computed(() => {
    switch (this.perfil()?.rol) {
      case 'director':
        return 'Consola del Director';
      case 'csa':
        return 'Consola del CSA';
      default:
        return 'Consolas';
    }
  });

  protected readonly nav = computed(() => {
    const perfil = this.perfil();
    return perfil ? NAV_CONSOLA.filter(item => item.roles.includes(perfil.rol)) : [];
  });

  private readonly parametros = toSignal(inject(ActivatedRoute).queryParamMap);
  /** El CSA que el director está viendo pasa a la siguiente pestaña. */
  protected readonly parametrosPestana = computed(() =>
    parametrosDePestana(this.perfil()?.rol, this.parametros()?.get('csa')),
  );

  private readonly propuestas = inject(PropuestasPendientesService);
  /** Propuestas pendientes del CSA conectado (0 para el director). */
  protected readonly pendientes = this.propuestas.cuenta;

  constructor() {
    effect(() => {
      this.perfil();
      untracked(() => void this.propuestas.refrescar());
    });
  }
}
