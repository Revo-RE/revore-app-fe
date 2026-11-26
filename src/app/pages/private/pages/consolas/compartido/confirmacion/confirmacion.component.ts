import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  input,
  output,
  viewChild,
} from '@angular/core';

/**
 * Diálogo de confirmación (elemento <dialog> nativo, modal). Se abre al
 * aparecer: la pantalla lo muestra con @if y lo quita al recibir una respuesta.
 */
@Component({
  selector: 'app-confirmacion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    dialog {
      max-width: 440px;
      border: 1px solid var(--c-borde);
      border-radius: 10px;
      padding: 24px;
      color: var(--c-marino-oscuro);
      font-family: 'Inter', sans-serif;
    }
    dialog::backdrop {
      background: rgba(17, 27, 48, 0.45);
    }
    p {
      margin: 0 0 20px;
      font-size: 14px;
      color: var(--c-texto-2);
    }
    .acciones {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
  `,
  template: `
    <dialog #dialogo (close)="alCerrar()">
      <h2 class="c-titulo-seccion">{{ titulo() }}</h2>
      <p>{{ mensaje() }}</p>
      <div class="acciones">
        <button type="button" class="c-boton c-boton--secundario" (click)="dialogo.close()">Cancelar</button>
        <button type="button" class="c-boton" (click)="aceptar()">{{ textoConfirmar() }}</button>
      </div>
    </dialog>
  `,
})
export class ConfirmacionComponent {
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input('Confirmar');

  readonly confirmar = output<void>();
  readonly cancelar = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private confirmado = false;

  constructor() {
    afterNextRender(() => this.dialogo().nativeElement.showModal());
  }

  protected aceptar(): void {
    this.confirmado = true;
    this.dialogo().nativeElement.close();
  }

  protected alCerrar(): void {
    if (this.confirmado) this.confirmar.emit();
    else this.cancelar.emit();
  }
}
