import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { conLigas, leerDetalle, partesDeCampo } from './detalle.logica';

/**
 * Muestra el detalle: las líneas con etiqueta como una lista corta, el resto
 * como texto y la cita de la nota como cita, con "Abrir nota" si hay liga.
 * En "Fuente" y "Nota de la reunión" la nota sale como liga con su título; las
 * demás ligas del detalle, tal cual. Todas abren en pestaña nueva.
 */
@Component({
  selector: 'app-detalle-actividad',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .campos {
      margin: 0 0 8px;
      font-size: 13px;
    }
    .campos dd,
    .texto {
      overflow-wrap: anywhere;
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
    @if (campos().length) {
      <dl class="c-datos campos">
        @for (c of campos(); track $index) {
          <dt>{{ c.etiqueta }}</dt>
          <!-- En una línea: el texto lleva sus propios espacios y saltos -->
          <dd>@for (p of c.partes; track $index) {@if (p.url) {<a class="c-liga" [href]="p.url" target="_blank" rel="noopener noreferrer">{{ p.texto }}</a>} @else {<span>{{ p.texto }}</span>}}</dd>
        }
      </dl>
    }
    @if (partesTexto().length) {
      <p class="texto">@for (p of partesTexto(); track $index) {@if (p.url) {<a class="c-liga" [href]="p.url" target="_blank" rel="noopener noreferrer">{{ p.texto }}</a>} @else {<span>{{ p.texto }}</span>}}</p>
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
  protected readonly campos = computed(() =>
    this.leido().campos.map(c => ({ etiqueta: c.etiqueta, partes: partesDeCampo(c) })),
  );
  /** El texto sin etiqueta, en pedazos: texto y ligas. */
  protected readonly partesTexto = computed(() => conLigas(this.leido().texto));
  protected readonly citaFinal = computed(() => this.cita()?.trim() || this.leido().cita);
}
