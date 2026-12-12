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
import { RutinaRepo, type CatalogoPorEvento, type PorEventoCreada, type ProyectoMio } from '../../datos/rutina.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { DISPARADORES, MAX_QUE_PASO, clientesDe, proyectosPorCliente, validarPorEvento } from './rutina.logica';

/**
 * Registrar una instancia por evento (la mini-sesión por disparador u otra que
 * el director haya agregado) en la semana en curso: qué la provocó, el proyecto
 * o cliente según su unidad, y qué pasó. Guarda con consolas_crear_por_evento;
 * si la base la rechaza, el diálogo se queda abierto con su mensaje tal cual.
 */
@Component({
  selector: 'app-nueva-por-evento',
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
    .que-es {
      margin: 0 0 16px;
      font-size: 13px;
      color: var(--c-texto-2);
    }
    textarea {
      min-height: 96px;
      resize: vertical;
    }
    .cuenta {
      justify-self: end;
      font-size: 11px;
      color: var(--c-acero);
    }
    .ayuda {
      margin: 0 0 12px;
      font-size: 12px;
      color: var(--c-acero);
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
      <h2 class="c-titulo-seccion">{{ instancia().nombre }}</h2>
      @if (instancia().notas; as notas) {
        <p class="que-es">{{ notas }}</p>
      }

      <label class="c-campo">
        <span>¿Qué la provocó?</span>
        <select #campoDisparador class="c-input" [disabled]="guardando()" [(ngModel)]="disparador">
          <option value="" disabled>Elige una opción</option>
          @for (d of disparadores; track d.valor) {
            <option [value]="d.valor">{{ d.etiqueta }}</option>
          }
        </select>
      </label>

      @if (unidad() === 'proyecto') {
        <label class="c-campo">
          <span>Proyecto</span>
          <select class="c-input" [disabled]="guardando() || cargandoProyectos()" [(ngModel)]="proyectoId">
            <option value="" disabled>{{ cargandoProyectos() ? 'Cargando tus proyectos…' : 'Elige el proyecto' }}</option>
            @for (g of gruposProyectos(); track g.cliente) {
              <optgroup [label]="g.cliente">
                @for (p of g.proyectos; track p.id) {
                  <option [value]="p.id">{{ p.nombre }}</option>
                }
              </optgroup>
            }
          </select>
        </label>
      } @else if (unidad() === 'cliente') {
        <label class="c-campo">
          <span>Cliente</span>
          <select class="c-input" [disabled]="guardando() || cargandoProyectos()" [(ngModel)]="clienteNombre">
            <option value="" disabled>{{ cargandoProyectos() ? 'Cargando tus clientes…' : 'Elige el cliente' }}</option>
            @for (c of clientes(); track c) {
              <option [value]="c">{{ c }}</option>
            }
          </select>
        </label>
      }
      @if (sinCartera()) {
        <p class="ayuda">No encontramos proyectos en tu cartera. Si es un error, avísale al director.</p>
      }

      <label class="c-campo">
        <span>¿Qué pasó?</span>
        <textarea
          class="c-input"
          [attr.maxlength]="maximo"
          placeholder="Por ejemplo: el gerente renunció y se cayeron 3 apartados"
          [disabled]="guardando()"
          [(ngModel)]="quePaso"
        ></textarea>
        <small class="cuenta">{{ quePaso.length }} / {{ maximo }}</small>
      </label>

      <p class="ayuda">Evidencia para cerrarla: el diagnóstico y la actividad o el escalamiento que salga.</p>

      @if (error(); as e) {
        <app-aviso-error [error]="e" [reintentable]="e.tipo === 'red'" (reintentar)="reintentar()" />
      }

      <div class="acciones">
        <button type="button" class="c-boton c-boton--secundario" [disabled]="guardando()" (click)="cancelar()">Cancelar</button>
        <button type="button" class="c-boton" [disabled]="guardando() || cargandoProyectos()" (click)="registrar()">
          {{ guardando() ? 'Registrando…' : 'Registrar' }}
        </button>
      </div>
    </dialog>
  `,
})
export class NuevaPorEventoComponent {
  private readonly repo = inject(RutinaRepo);

  /** La instancia por evento del catálogo (título y unidad del diálogo). */
  readonly instancia = input.required<CatalogoPorEvento>();

  readonly registrada = output<PorEventoCreada>();
  readonly cerrar = output<void>();

  protected readonly disparadores = DISPARADORES;
  protected readonly maximo = MAX_QUE_PASO;
  protected readonly unidad = computed(() => this.instancia().unidad);
  private readonly necesitaCartera = computed(() => this.unidad() === 'proyecto' || this.unidad() === 'cliente');

  private readonly proyectos = signal<ProyectoMio[]>([]);
  protected readonly cargandoProyectos = signal(false);
  private readonly cargoProyectos = signal(false);
  protected readonly gruposProyectos = computed(() => proyectosPorCliente(this.proyectos()));
  protected readonly clientes = computed(() => clientesDe(this.proyectos()));
  protected readonly sinCartera = computed(
    () => this.necesitaCartera() && this.cargoProyectos() && !this.proyectos().length,
  );

  protected disparador = '';
  protected proyectoId = '';
  protected clienteNombre = '';
  protected quePaso = '';
  protected readonly guardando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private readonly campoDisparador = viewChild.required<ElementRef<HTMLSelectElement>>('campoDisparador');

  constructor() {
    afterNextRender(() => {
      this.dialogo().nativeElement.showModal();
      this.campoDisparador().nativeElement.focus();
      if (this.necesitaCartera()) void this.cargarProyectos();
    });
  }

  private async cargarProyectos(): Promise<void> {
    this.cargandoProyectos.set(true);
    this.error.set(null);
    const r = await this.repo.misProyectos();
    this.cargandoProyectos.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    this.proyectos.set(r.datos);
    this.cargoProyectos.set(true);
    // Con un solo proyecto (o cliente), ya queda elegido.
    const grupos = this.gruposProyectos();
    if (this.unidad() === 'proyecto' && grupos.length === 1 && grupos[0].proyectos.length === 1) {
      this.proyectoId = grupos[0].proyectos[0].id;
    }
    if (this.unidad() === 'cliente' && this.clientes().length === 1) this.clienteNombre = this.clientes()[0];
  }

  protected reintentar(): void {
    if (this.necesitaCartera() && !this.cargoProyectos()) void this.cargarProyectos();
    else void this.registrar();
  }

  protected async registrar(): Promise<void> {
    const unidad = this.unidad();
    const invalido = validarPorEvento(
      { disparador: this.disparador, proyectoId: this.proyectoId, clienteNombre: this.clienteNombre, quePaso: this.quePaso },
      unidad,
    );
    if (invalido) {
      this.error.set({ tipo: 'validacion', titulo: 'Falta un dato', mensaje: invalido });
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    const r = await this.repo.crearPorEvento({
      catalogoId: this.instancia().id,
      disparador: this.disparador,
      motivo: this.quePaso.trim(),
      proyectoId: unidad === 'proyecto' ? this.proyectoId : null,
      clienteNombre: unidad === 'cliente' ? this.clienteNombre : null,
    });
    this.guardando.set(false);
    if (r.ok) this.registrada.emit(r.datos);
    else this.error.set(r.error);
  }

  protected cancelar(): void {
    if (!this.guardando()) this.cerrar.emit();
  }
}
