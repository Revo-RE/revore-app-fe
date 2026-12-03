import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CatalogoRepo } from '../../datos/catalogo.repo';
import type { ElementoCatalogo } from '../../datos/configuracion.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { textoONulo } from '../../nucleo/formularios';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { UNIDADES_NUEVA, cadenciasDeUnidad, opcionesPosicion, validarInstancia } from './configuracion.logica';

/**
 * Agregar una instancia al catálogo de la rutina: se genera para todos los CSA
 * desde el lunes siguiente. Guarda con consolas_catalogo_agregar; si la base la
 * rechaza, el diálogo se queda abierto con su mensaje tal cual.
 */
@Component({
  selector: 'app-agregar-instancia',
  imports: [FormsModule, AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    dialog {
      width: min(540px, calc(100vw - 32px));
      border: 1px solid var(--c-borde);
      border-radius: 10px;
      padding: 24px;
      color: var(--c-marino-oscuro);
      font-family: 'Inter', sans-serif;
    }
    dialog::backdrop {
      background: rgba(17, 27, 48, 0.45);
    }
    .doble {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .check {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      margin-bottom: 12px;
      cursor: pointer;
    }
    .pie {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px 16px;
      margin-top: 8px;
    }
    .desde {
      font-size: 13px;
      color: var(--c-texto-2);
    }
    .acciones {
      display: flex;
      gap: 10px;
      margin-left: auto;
    }
  `,
  template: `
    <dialog #dialogo (cancel)="$event.preventDefault(); cancelar()">
      <h2 class="c-titulo-seccion">Agregar instancia</h2>

      <label class="c-campo">
        <span>Nombre</span>
        <input #campoNombre class="c-input" type="text" maxlength="80" [(ngModel)]="nombre" [disabled]="guardando()" />
      </label>
      <div class="doble">
        <label class="c-campo">
          <span>Unidad</span>
          <select class="c-input" [disabled]="guardando()" (change)="elegirUnidad($any($event.target).value)">
            @for (u of unidades; track u.valor) {
              <option [value]="u.valor" [selected]="u.valor === unidad()">{{ u.etiqueta }}</option>
            }
          </select>
        </label>
        <label class="c-campo">
          <span>Cadencia</span>
          <select class="c-input" [disabled]="guardando()" (change)="cadencia.set($any($event.target).value)">
            @for (c of cadencias(); track c.valor) {
              <option [value]="c.valor" [selected]="c.valor === cadencia()">{{ c.etiqueta }}</option>
            }
          </select>
        </label>
      </div>
      <div class="doble">
        <label class="c-campo">
          <span>Día sugerido (opcional)</span>
          <input class="c-input" type="text" placeholder="p. ej. mar–jue" [(ngModel)]="diaSugerido" [disabled]="guardando()" />
        </label>
        <label class="c-campo">
          <span>Posición</span>
          <select class="c-input" [disabled]="guardando()" (change)="despuesDe = $any($event.target).value">
            @for (p of posiciones(); track p.valor) {
              <option [value]="p.valor" [selected]="p.valor === despuesDe">
                {{ p.valor ? 'Después de ' + p.etiqueta : p.etiqueta }}
              </option>
            }
          </select>
        </label>
      </div>
      <label class="c-campo">
        <span>Notas (opcional)</span>
        <input class="c-input" type="text" placeholder="Qué cuenta como evidencia" [(ngModel)]="notas" [disabled]="guardando()" />
      </label>
      <label class="check">
        <input type="checkbox" [(ngModel)]="requiereEvidencia" [disabled]="guardando()" />
        Requiere evidencia
      </label>
      <label class="c-campo">
        <span>Motivo</span>
        <textarea class="c-input" maxlength="300" [(ngModel)]="motivo" [disabled]="guardando()"></textarea>
      </label>

      @if (error(); as e) {
        <app-aviso-error [error]="e" />
      }

      <div class="pie">
        <span class="desde">Se genera para todos los CSA desde {{ desde() }}.</span>
        <div class="acciones">
          <button type="button" class="c-boton c-boton--secundario" [disabled]="guardando()" (click)="cancelar()">
            Cancelar
          </button>
          <button type="button" class="c-boton" [disabled]="guardando()" (click)="guardar()">
            {{ guardando() ? 'Guardando…' : 'Agregar' }}
          </button>
        </div>
      </div>
    </dialog>
  `,
})
export class AgregarInstanciaComponent {
  private readonly repo = inject(CatalogoRepo);

  /** El catálogo de los CSA (activas y retiradas): nombres ocupados y posiciones. */
  readonly catalogo = input.required<ElementoCatalogo[]>();
  readonly desde = input.required<string>();

  /** Se agregó: trae la semana desde la que se genera. */
  readonly agregada = output<string>();
  readonly cerrar = output<void>();

  protected readonly unidades = UNIDADES_NUEVA;
  protected readonly unidad = signal('portafolio');
  protected readonly cadencia = signal('semanal');
  protected readonly cadencias = computed(() => cadenciasDeUnidad(this.unidad()));
  protected readonly posiciones = computed(() => opcionesPosicion(this.catalogo()));

  protected nombre = '';
  protected diaSugerido = '';
  protected notas = '';
  protected requiereEvidencia = true;
  protected despuesDe = '';
  protected motivo = '';
  protected readonly guardando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly campoNombre = viewChild.required<ElementRef<HTMLInputElement>>('campoNombre');

  constructor() {
    afterNextRender(() => {
      this.dialogo().nativeElement.showModal();
      this.campoNombre().nativeElement.focus();
    });
  }

  /** "Según contrato" solo existe por cliente: si la unidad cambia, la cadencia vuelve a semanal. */
  protected elegirUnidad(unidad: string): void {
    this.unidad.set(unidad);
    if (!cadenciasDeUnidad(unidad).some(c => c.valor === this.cadencia())) this.cadencia.set('semanal');
  }

  protected async guardar(): Promise<void> {
    const invalido = validarInstancia(
      { nombre: this.nombre, unidad: this.unidad(), cadencia: this.cadencia(), motivo: this.motivo },
      this.catalogo(),
    );
    if (invalido) {
      this.error.set({ tipo: 'validacion', titulo: 'Falta un dato', mensaje: invalido });
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    const r = await this.repo.agregar({
      nombre: this.nombre.trim(),
      unidad: this.unidad(),
      cadencia: this.cadencia(),
      diaSugerido: textoONulo(this.diaSugerido),
      notas: textoONulo(this.notas),
      requiereEvidencia: this.requiereEvidencia,
      despuesDe: this.despuesDe || null,
      motivo: this.motivo.trim(),
    });
    this.guardando.set(false);
    if (r.ok) this.agregada.emit(r.datos.desdeSemana || this.desde());
    else this.error.set(r.error);
  }

  protected cancelar(): void {
    if (!this.guardando()) this.cerrar.emit();
  }
}
