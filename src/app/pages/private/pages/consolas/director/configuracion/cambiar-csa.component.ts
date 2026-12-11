import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  type OnInit,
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
import type { ErrorConsola } from '../../nucleo/errores';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { ParaQuienComponent } from './para-quien.component';
import {
  alcanceDe,
  mismoAlcance,
  nombresDeAlcance,
  paraEnFrase,
  usuarioIdsDeAlcance,
  validarAlcance,
  validarMotivo,
  type Alcance,
  type CsaConfigurable,
  type FilaDelCatalogo,
} from './configuracion.logica';

/**
 * "Cambiar CSA…": para quién es una instancia activa del catálogo (todos los
 * CSA o solo algunos), con motivo. Guarda con consolas_catalogo_alcance; un CSA
 * que se agrega la recibe desde la próxima semana y uno que se quita deja de
 * recibirla en la generación del lunes. Si la base lo rechaza, el diálogo se
 * queda abierto con su mensaje tal cual.
 */
@Component({
  selector: 'app-cambiar-csa',
  imports: [FormsModule, AvisoErrorComponent, ParaQuienComponent],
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
      font-size: 14px;
      color: var(--c-texto-2);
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
      <h2 class="c-titulo-seccion">Cambiar CSA · «{{ instancia().nombre }}»</h2>
      <p class="mensaje">
        Un CSA que se agrega la recibe desde {{ desde() }}; uno que se quita deja de recibirla en la generación del lunes.
        La semana en curso no cambia.
      </p>

      <app-para-quien [csas]="csas()" [(alcance)]="alcance" [deshabilitado]="guardando()" />
      <label class="c-campo">
        <span>Motivo</span>
        <textarea class="c-input" maxlength="300" [(ngModel)]="motivo" [disabled]="guardando()"></textarea>
      </label>

      @if (error(); as e) {
        <app-aviso-error [error]="e" />
      }

      <div class="pie">
        <span class="desde">Se genera para {{ paraFrase() }} desde {{ desde() }}.</span>
        <div class="acciones">
          <button type="button" class="c-boton c-boton--secundario" [disabled]="guardando()" (click)="cancelar()">
            Cancelar
          </button>
          <button type="button" class="c-boton" [disabled]="guardando()" (click)="guardar()">
            {{ guardando() ? 'Guardando…' : 'Guardar' }}
          </button>
        </div>
      </div>
    </dialog>
  `,
})
export class CambiarCsaComponent implements OnInit {
  private readonly repo = inject(CatalogoRepo);

  /** La instancia activa, con su asignación de hoy. */
  readonly instancia = input.required<FilaDelCatalogo>();
  /** CSA activos, por nombre y PRUEBA al final. */
  readonly csas = input.required<CsaConfigurable[]>();
  /** La próxima semana. */
  readonly desde = input.required<string>();

  /** Se guardó: trae el aviso "Desde … se genera para …". */
  readonly guardado = output<string>();
  readonly cerrar = output<void>();

  /** Precargado con la asignación de hoy al abrir. */
  protected readonly alcance = signal<Alcance>({ todos: true, usuarioIds: [] });
  private inicial: Alcance = { todos: true, usuarioIds: [] };
  protected readonly paraFrase = computed(() => paraEnFrase(this.alcance().todos, nombresDeAlcance(this.alcance(), this.csas())));
  protected motivo = '';
  protected readonly guardando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    afterNextRender(() => this.dialogo().nativeElement.showModal());
  }

  ngOnInit(): void {
    const f = this.instancia();
    this.inicial = alcanceDe(f.paraTodos, f.asignados, this.csas());
    this.alcance.set(this.inicial);
  }

  protected async guardar(): Promise<void> {
    const a = this.alcance();
    const invalido =
      validarAlcance(a) ??
      (mismoAlcance(a, this.inicial) ? 'Es la misma asignación de hoy: elige otros CSA o cancela.' : null) ??
      validarMotivo(this.motivo);
    if (invalido) {
      this.error.set({ tipo: 'validacion', titulo: 'Falta un dato', mensaje: invalido });
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    const r = await this.repo.alcance(this.instancia().id, usuarioIdsDeAlcance(a), this.motivo.trim());
    this.guardando.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    // Lo que dice la base; si no trae nombres, lo elegido aquí.
    const para = r.datos.paraTodos
      ? paraEnFrase(true, [])
      : r.datos.csas.length
        ? paraEnFrase(false, r.datos.csas)
        : this.paraFrase();
    this.guardado.emit(`Desde ${r.datos.desdeSemana || this.desde()} se genera para ${para}.`);
  }

  protected cancelar(): void {
    if (!this.guardando()) this.cerrar.emit();
  }
}
