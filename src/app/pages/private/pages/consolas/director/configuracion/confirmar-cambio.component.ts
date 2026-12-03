import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ErrorConsola } from '../../nucleo/errores';
import { textoONulo } from '../../nucleo/formularios';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';

/**
 * Confirmación chica antes de guardar una cadencia, con "Motivo" opcional.
 * Se queda abierta mientras guarda y si la base rechaza el cambio (muestra su
 * mensaje); la pantalla la quita cuando se guardó o se canceló.
 */
@Component({
  selector: 'app-confirmar-cambio',
  imports: [FormsModule, AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    dialog {
      width: min(460px, calc(100vw - 32px));
      border: 1px solid var(--c-borde);
      border-radius: 10px;
      padding: 24px;
      color: var(--c-marino-oscuro);
      font-family: 'Inter', sans-serif;
    }
    dialog::backdrop {
      background: rgba(17, 27, 48, 0.45);
    }
    .mensaje {
      margin: 0 0 16px;
      font-size: 14px;
      color: var(--c-texto-2);
    }
    .acciones {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
    }
  `,
  template: `
    <dialog #dialogo (cancel)="$event.preventDefault(); cancelar.emit()">
      <h2 class="c-titulo-seccion">{{ titulo() }}</h2>
      <p class="mensaje">{{ mensaje() }}</p>
      <label class="c-campo">
        <span>Motivo (opcional)</span>
        <textarea class="c-input" maxlength="300" [(ngModel)]="motivo" [disabled]="guardando()"></textarea>
      </label>
      @if (error(); as e) {
        <app-aviso-error [error]="e" />
      }
      <div class="acciones">
        <button type="button" class="c-boton c-boton--secundario" [disabled]="guardando()" (click)="cancelar.emit()">
          Cancelar
        </button>
        <button type="button" class="c-boton" [disabled]="guardando()" (click)="guardar.emit(motivoFinal())">
          {{ guardando() ? 'Guardando…' : 'Guardar' }}
        </button>
      </div>
    </dialog>
  `,
})
export class ConfirmarCambioComponent {
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly guardando = input(false);
  readonly error = input<ErrorConsola | null>(null);

  readonly guardar = output<string | null>();
  readonly cancelar = output<void>();

  protected motivo = '';
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    afterNextRender(() => this.dialogo().nativeElement.showModal());
  }

  protected motivoFinal(): string | null {
    return textoONulo(this.motivo);
  }
}
