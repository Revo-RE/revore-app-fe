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
import {
  cadenciaPorOmision,
  cadenciasDeUnidad,
  combinaciones,
  unidadesDe,
  validarInstancia,
} from './configuracion.logica';

/**
 * Agregar una instancia al catálogo de la rutina: la tienen todos los CSAs
 * desde el lunes siguiente. Solo combinaciones de unidad y cadencia que ya
 * existen en el catálogo (el generador ya sabe generarlas). Guarda con
 * consolas_catalogo_agregar; si la base la rechaza, se queda abierto con su mensaje.
 */
@Component({
  selector: 'app-agregar-instancia',
  imports: [FormsModule, AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    dialog {
      width: min(520px, calc(100vw - 32px));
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
      font-size: 13px;
      color: var(--c-texto-2);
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
    .acciones {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 8px;
    }
  `,
  template: `
    <dialog #dialogo (cancel)="$event.preventDefault(); cancelar()">
      <h2 class="c-titulo-seccion">Agregar instancia al catálogo</h2>
      <p class="mensaje">
        La tendrán todos los CSAs (PRUEBA incluido) desde {{ desde() }}. La semana en curso no cambia. Para que un
        CSA no la tenga, quítasela desde su fila.
      </p>

      <label class="c-campo">
        <span>Nombre</span>
        <input #campoNombre class="c-input" type="text" maxlength="80" [(ngModel)]="nombre" [disabled]="guardando()" />
      </label>
      <label class="c-campo">
        <span>Nota (opcional)</span>
        <input
          class="c-input"
          type="text"
          maxlength="300"
          placeholder="p. ej. incluye la revisión de aprendizajes"
          [(ngModel)]="notas"
          [disabled]="guardando()"
        />
      </label>
      <div class="doble">
        <label class="c-campo">
          <span>Unidad</span>
          <select class="c-input" [disabled]="guardando()" (change)="elegirUnidad($any($event.target).value)">
            @for (u of unidades(); track u.valor) {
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
      <label class="c-campo">
        <span>Día sugerido (opcional)</span>
        <input class="c-input" type="text" maxlength="30" placeholder="p. ej. mar–jue" [(ngModel)]="diaSugerido" [disabled]="guardando()" />
      </label>
      <label class="check">
        <input type="checkbox" [(ngModel)]="requiereEvidencia" [disabled]="guardando()" />
        Requiere evidencia para marcarla hecha
      </label>
      <label class="c-campo">
        <span>Motivo (opcional)</span>
        <textarea class="c-input" maxlength="300" [(ngModel)]="motivo" [disabled]="guardando()"></textarea>
      </label>

      @if (error(); as e) {
        <app-aviso-error [error]="e" />
      }

      <div class="acciones">
        <button type="button" class="c-boton c-boton--secundario" [disabled]="guardando()" (click)="cancelar()">
          Cancelar
        </button>
        <button type="button" class="c-boton" [disabled]="guardando()" (click)="guardar()">
          {{ guardando() ? 'Guardando…' : 'Agregar' }}
        </button>
      </div>
    </dialog>
  `,
})
export class AgregarInstanciaComponent {
  private readonly repo = inject(CatalogoRepo);

  /** Todo el catálogo (activas y retiradas): de ahí salen las combinaciones y los nombres ocupados. */
  readonly catalogo = input.required<ElementoCatalogo[]>();
  readonly desde = input.required<string>();

  /** Se agregó: trae la semana desde la que se genera. */
  readonly agregada = output<string>();
  readonly cerrar = output<void>();

  protected readonly combos = computed(() => combinaciones(this.catalogo()));
  protected readonly unidades = computed(() => unidadesDe(this.combos()));
  protected readonly unidad = signal('proyecto');
  protected readonly cadencia = signal('');
  protected readonly cadencias = computed(() => cadenciasDeUnidad(this.combos(), this.unidad()));

  protected nombre = '';
  protected notas = '';
  protected diaSugerido = '';
  protected requiereEvidencia = true;
  protected motivo = '';
  protected readonly guardando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly campoNombre = viewChild.required<ElementRef<HTMLInputElement>>('campoNombre');

  constructor() {
    afterNextRender(() => {
      const unidades = this.unidades().map(u => u.valor);
      if (!unidades.includes(this.unidad())) this.unidad.set(unidades[0] ?? '');
      this.cadencia.set(cadenciaPorOmision(this.combos(), this.unidad()));
      this.dialogo().nativeElement.showModal();
      this.campoNombre().nativeElement.focus();
    });
  }

  protected elegirUnidad(unidad: string): void {
    this.unidad.set(unidad);
    this.cadencia.set(cadenciaPorOmision(this.combos(), unidad));
  }

  protected async guardar(): Promise<void> {
    const invalido = validarInstancia(
      {
        nombre: this.nombre,
        unidad: this.unidad(),
        cadencia: this.cadencia(),
        diaSugerido: this.diaSugerido,
        notas: this.notas,
      },
      this.combos(),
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
      motivo: textoONulo(this.motivo),
    });
    this.guardando.set(false);
    if (r.ok) this.agregada.emit(r.datos.desdeSemana || this.desde());
    else this.error.set(r.error);
  }

  protected cancelar(): void {
    if (!this.guardando()) this.cerrar.emit();
  }
}
