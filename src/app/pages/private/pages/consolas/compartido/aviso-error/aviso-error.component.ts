import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { ErrorConsola } from '../../nucleo/errores';

/**
 * Aviso en línea para un error de la base, junto a la fila o el formulario
 * que falló. No desaparece solo. Los estilos (.c-aviso) vienen del shell.
 */
@Component({
  selector: 'app-aviso-error',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="c-aviso" role="alert">
      <strong class="c-aviso__titulo">{{ error().titulo }}</strong>
      <p class="c-aviso__mensaje">{{ error().mensaje }}</p>
      @if (error().detalleTecnico; as detalle) {
        <details>
          <summary>Detalle técnico</summary>
          <code>{{ detalle }}</code>
        </details>
      }
      @if (reintentable()) {
        <button type="button" class="c-boton c-boton--secundario" (click)="reintentar.emit()">Reintentar</button>
      }
    </div>
  `,
})
export class AvisoErrorComponent {
  readonly error = input.required<ErrorConsola>();
  readonly reintentable = input(false);
  readonly reintentar = output<void>();
}
