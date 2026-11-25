import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SesionConsolaService } from '../nucleo/sesion-consola.service';
import { ETIQUETA_ROL } from '../nucleo/tipos';
import { AvisoErrorComponent } from '../compartido/aviso-error/aviso-error.component';

/**
 * Inicio de la consola. En la fase 0 confirma el acceso (fila propia de
 * `consola_usuarios`) y la semana de la base. Desde la fase 1 manda a cada
 * quien a su primera pantalla.
 */
@Component({
  selector: 'app-inicio-consola',
  imports: [AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .inicio {
      display: grid;
      gap: 20px;
      max-width: 640px;
    }
  `,
  template: `
    @if (perfil(); as p) {
      <section class="inicio">
        <article class="c-tarjeta">
          <h2 class="c-label">Tu acceso</h2>
          <dl class="c-datos">
            <dt>Nombre</dt>
            <dd>{{ p.nombre }}</dd>
            <dt>Correo</dt>
            <dd>{{ p.correo }}</dd>
            <dt>Rol</dt>
            <dd>{{ etiquetaRol[p.rol] }}</dd>
            @if (p.csa_nombre) {
              <dt>En la rutina</dt>
              <dd>{{ p.csa_nombre }}</dd>
            }
          </dl>
        </article>

        @if (errorSemana(); as e) {
          <app-aviso-error [error]="e" [reintentable]="true" (reintentar)="recargarSemana()" />
        }

        <p class="c-vacio">
          Las pantallas de la consola aparecen aquí conforme se liberan. La primera es la rutina de la semana.
        </p>
      </section>
    }
  `,
})
export class InicioConsolaComponent {
  private readonly sesion = inject(SesionConsolaService);

  protected readonly perfil = this.sesion.perfil;
  protected readonly errorSemana = this.sesion.errorSemana;
  protected readonly etiquetaRol = ETIQUETA_ROL;

  protected recargarSemana(): void {
    void this.sesion.cargarSemanaActual();
  }
}
