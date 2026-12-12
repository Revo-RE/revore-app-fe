import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, signal } from '@angular/core';
import type { CatalogoPorEvento } from '../../datos/rutina.repo';

/**
 * "Nueva mini-sesión": con una sola instancia por evento la abre directo; con
 * varias, un menú con el nombre de cada una.
 */
@Component({
  selector: 'app-boton-por-evento',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'alClicFuera($event)',
    '(keydown.escape)': 'abierto.set(false)',
  },
  styles: `
    :host {
      position: relative;
      display: inline-block;
    }
    .menu {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      z-index: 10;
      min-width: 240px;
      margin: 0;
      padding: 4px 0;
      list-style: none;
      background: var(--c-fondo);
      border: 1px solid var(--c-borde);
      border-radius: 8px;
      box-shadow: 0 6px 20px rgba(17, 27, 48, 0.12);
    }
    .menu button {
      display: block;
      width: 100%;
      padding: 8px 14px;
      border: 0;
      background: none;
      text-align: left;
      font: 14px 'Inter', sans-serif;
      color: var(--c-marino-oscuro);
      cursor: pointer;
    }
    .menu button:hover,
    .menu button:focus-visible {
      background: var(--c-panel);
    }
  `,
  template: `
    <button
      type="button"
      class="c-boton c-boton--chico"
      [attr.aria-haspopup]="opciones().length > 1 ? 'menu' : null"
      [attr.aria-expanded]="opciones().length > 1 ? abierto() : null"
      (click)="alPulsar()"
    >
      Nueva mini-sesión
    </button>
    @if (abierto()) {
      <ul class="menu" role="menu">
        @for (o of opciones(); track o.id) {
          <li role="none">
            <button type="button" role="menuitem" (click)="elegirOpcion(o)">{{ o.nombre }}</button>
          </li>
        }
      </ul>
    }
  `,
})
export class BotonPorEventoComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Instancias por evento que el CSA puede crear esta semana (al menos una). */
  readonly opciones = input.required<CatalogoPorEvento[]>();
  readonly elegir = output<CatalogoPorEvento>();

  protected readonly abierto = signal(false);

  protected alPulsar(): void {
    const opciones = this.opciones();
    if (opciones.length === 1) this.elegir.emit(opciones[0]);
    else this.abierto.update(a => !a);
  }

  protected elegirOpcion(o: CatalogoPorEvento): void {
    this.abierto.set(false);
    this.elegir.emit(o);
  }

  protected alClicFuera(evento: Event): void {
    if (this.abierto() && !this.host.nativeElement.contains(evento.target as Node)) this.abierto.set(false);
  }
}
