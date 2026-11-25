import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SesionConsolaService } from '../nucleo/sesion-consola.service';
import { ETIQUETA_ROL } from '../nucleo/tipos';
import { etiquetaRango } from '../nucleo/semana';
import { NAV_CONSOLA } from './navegacion';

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
}
