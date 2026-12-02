import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { leerDetalle } from './detalle.logica';

/**
 * Muestra el detalle: las líneas con etiqueta como una lista corta, el resto
 * como texto y la cita de la nota como cita, con "Abrir nota" si hay liga.
 */
@Component({
  selector: 'app-detalle-actividad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .campos {
      margin: 0 0 8px;
      font-size: 13px;
    }
    .texto {
      margin: 0 0 8px;
      font-size: 13px;
      white-space: pre-line;
    }
    .cita {
      margin: 0 0 8px;
      padding: 6px 12px;
      border-left: 3px solid var(--c-niebla);
      font-size: 13px;
      font-style: italic;
      color: var(--c-texto-2);
    }
    .cita a {
      margin-left: 8px;
      font-style: normal;
      font-size: 12px;
    }
  `,
  template: `
    @if (leido().campos.length) {
      <dl class="c-datos campos">
        @for (c of leido().campos; track $index) {
          <dt>{{ c.etiqueta }}</dt>
          <dd>{{ c.valor }}</dd>
        }
      </dl>
    }
    @if (leido().texto; as t) {
      <p class="texto">{{ t }}</p>
    }
    @if (citaFinal(); as c) {
      <blockquote class="cita">
        «{{ c }}»
        @if (urlNota(); as url) {
          <a class="c-liga" [href]="url" target="_blank" rel="noopener noreferrer">Abrir nota</a>
        }
      </blockquote>
    }
  `,
})
export class DetalleActividadComponent {
  readonly texto = input<string | null>(null);
  /** Cita aparte (la de la propuesta). Si no viene, se usa la línea "Cita de la nota:" del detalle. */
  readonly cita = input<string | null>(null);
  readonly urlNota = input<string | null>(null);

  protected readonly leido = computed(() => leerDetalle(this.texto()));
  protected readonly citaFinal = computed(() => this.cita()?.trim() || this.leido().cita);
}
