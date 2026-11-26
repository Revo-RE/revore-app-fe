import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { VistaCsaService } from '../vista-csa.service';
import { SesionConsolaService } from '../../nucleo/sesion-consola.service';
import { AvisoErrorComponent } from '../aviso-error/aviso-error.component';

/** Selector de CSA para el director. Usa el VistaCsaService de la pantalla. */
@Component({
  selector: 'app-selector-csa',
  imports: [AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .selector {
      display: flex;
      align-items: flex-end;
      gap: 20px;
      margin-bottom: 12px;
    }
    .selector .c-campo {
      min-width: 220px;
      margin: 0;
    }
    .check {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      padding-bottom: 8px;
      cursor: pointer;
    }
  `,
  template: `
    @if (esDirector()) {
      <div class="selector">
        <label class="c-campo">
          <span>CSA</span>
          <select class="c-input" (change)="vista.elegir($any($event.target).value)">
            @for (n of vista.csasEnLista(); track n) {
              <option [value]="n" [selected]="n === vista.csa()">{{ n }}</option>
            }
          </select>
        </label>
        <label class="check">
          <input
            type="checkbox"
            [checked]="vista.pruebaVisible()"
            (change)="vista.alternarPrueba($any($event.target).checked)"
          />
          Incluir el CSA de prueba
        </label>
      </div>
      @if (vista.errorCsas(); as e) {
        <app-aviso-error [error]="e" [reintentable]="true" (reintentar)="vista.cargarCsas()" />
      }
    }
  `,
})
export class SelectorCsaComponent {
  protected readonly vista = inject(VistaCsaService);
  protected readonly esDirector = inject(SesionConsolaService).esDirector;
}
