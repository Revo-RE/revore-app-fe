import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import type { Alcance, CsaConfigurable } from './configuracion.logica';

let siguiente = 0;

/**
 * "Para quién" de una instancia del catálogo: "Todos los CSA" o "Solo algunos
 * CSA" con la lista de CSA activos (PRUEBA al final) para elegir. Solo edita el
 * valor; quien lo usa valida que haya al menos uno y guarda.
 */
@Component({
  selector: 'app-para-quien',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    fieldset {
      border: 0;
      padding: 0;
      margin: 0 0 12px;
      min-width: 0;
    }
    legend {
      padding: 0;
      margin-bottom: 6px;
      font-size: 12px;
      font-weight: 600;
      color: var(--c-acero);
    }
    .opciones {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 20px;
    }
    label {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      cursor: pointer;
    }
    .lista {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 6px 12px;
      margin-top: 10px;
      padding: 10px 12px;
      border: 1px solid var(--c-borde);
      border-radius: 6px;
      background: var(--c-panel);
      max-height: 180px;
      overflow-y: auto;
    }
    .vacio {
      margin: 0;
      font-size: 13px;
      color: var(--c-acero);
    }
  `,
  template: `
    <fieldset>
      <legend>Para quién</legend>
      <div class="opciones">
        <label>
          <input type="radio" [name]="nombre" [checked]="alcance().todos" [disabled]="deshabilitado()" (change)="elegirTodos(true)" />
          Todos los CSA
        </label>
        <label>
          <input type="radio" [name]="nombre" [checked]="!alcance().todos" [disabled]="deshabilitado()" (change)="elegirTodos(false)" />
          Solo algunos CSA
        </label>
      </div>
      @if (!alcance().todos) {
        <div class="lista" role="group" aria-label="CSA que la reciben">
          @for (c of csas(); track c.id) {
            <label>
              <input
                type="checkbox"
                [checked]="elegidos().has(c.id)"
                [disabled]="deshabilitado()"
                (change)="alternar(c.id, $any($event.target).checked)"
              />
              {{ c.csaNombre }}
            </label>
          } @empty {
            <p class="vacio">No hay CSA activos.</p>
          }
        </div>
      }
    </fieldset>
  `,
})
export class ParaQuienComponent {
  /** CSA activos, por nombre y PRUEBA al final. */
  readonly csas = input.required<CsaConfigurable[]>();
  readonly alcance = model.required<Alcance>();
  readonly deshabilitado = input(false);

  protected readonly nombre = `para-quien-${++siguiente}`;
  protected readonly elegidos = computed(() => new Set(this.alcance().usuarioIds));

  protected elegirTodos(todos: boolean): void {
    this.alcance.update(a => ({ ...a, todos }));
  }

  protected alternar(id: string, marcado: boolean): void {
    this.alcance.update(a => ({
      ...a,
      usuarioIds: marcado ? [...a.usuarioIds.filter(x => x !== id), id] : a.usuarioIds.filter(x => x !== id),
    }));
  }
}
