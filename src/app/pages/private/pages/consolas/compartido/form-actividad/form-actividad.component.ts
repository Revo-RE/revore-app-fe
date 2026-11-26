import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { ProyectoDelCsa } from '../../datos/rutina.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { textoONulo } from '../../nucleo/formularios';
import { AvisoErrorComponent } from '../aviso-error/aviso-error.component';
import { SelectorResponsableComponent } from '../selector-responsable/selector-responsable.component';
import { ROLES_RESPONSABLE, conPrefijoPrueba, validarActividad } from './actividad.logica';

/** Lo que el formulario entrega a la pantalla. El título ya trae el prefijo de prueba si toca. */
export interface DatosActividad {
  titulo: string;
  metricaExito: string;
  responsableRol: string;
  responsableId: string | null;
  vence: string;
  detalle: string | null;
  /** Proyecto elegido de la lista del CSA, o null ("Ninguno"). */
  proyecto: ProyectoDelCsa | null;
}

/**
 * Alta de una actividad con los cuatro elementos (acción, responsable, fecha y
 * métrica de éxito). El proyecto es opcional y solo se elige de los proyectos
 * del CSA; nunca se teclea. Lo usan la rutina (derivadas) y Compromisos (manuales).
 */
@Component({
  selector: 'app-form-actividad',
  imports: [FormsModule, AvisoErrorComponent, SelectorResponsableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .form {
      border: 1px solid var(--c-borde);
      border-radius: 8px;
      padding: 14px;
      margin-bottom: 12px;
      background: var(--c-fondo);
    }
    .fila {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .ayuda {
      display: block;
      font-size: 12px;
      color: var(--c-acero);
    }
    .fijo {
      margin: 0 0 10px;
      font-size: 14px;
    }
    .acciones {
      display: flex;
      gap: 10px;
      margin-top: 4px;
    }
  `,
  template: `
    <div class="form">
      <label class="c-campo">
        <span>Acción concreta</span>
        @if (esPrueba()) {
          <small class="ayuda">Se guarda con el prefijo [PRUEBA].</small>
        }
        <input #campoTitulo class="c-input" type="text" maxlength="200" [(ngModel)]="titulo" />
      </label>

      <div class="fila">
        <label class="c-campo">
          <span>Rol del responsable</span>
          <select class="c-input" [(ngModel)]="responsableRol">
            <option value="" disabled>Elige un rol</option>
            @for (r of roles; track r.valor) {
              <option [value]="r.valor">{{ r.etiqueta }}</option>
            }
          </select>
        </label>
        <label class="c-campo">
          <span>Vence</span>
          <input class="c-input" type="date" [(ngModel)]="vence" />
        </label>
      </div>

      <app-selector-responsable [(valor)]="responsableId" [esPrueba]="esPrueba()" />

      <label class="c-campo">
        <span>Métrica de éxito</span>
        <input class="c-input" type="text" maxlength="200" [(ngModel)]="metricaExito" />
      </label>

      @if (proyectoFijo(); as p) {
        <p class="fijo">
          <span class="c-label">Proyecto</span><br />
          {{ p.proyecto }}{{ p.cliente ? ' · ' + p.cliente : '' }}
        </p>
      } @else {
        <label class="c-campo">
          <span>Proyecto (opcional)</span>
          <select class="c-input" [(ngModel)]="proyectoId">
            <option value="">Ninguno</option>
            @for (p of opcionesProyecto(); track p.proyectoId) {
              <option [value]="p.proyectoId">{{ p.proyectoNombre }}{{ p.clienteNombre ? ' · ' + p.clienteNombre : '' }}</option>
            }
          </select>
          @if (!opcionesProyecto().length) {
            <small class="ayuda">
              {{
                esPrueba()
                  ? 'El CSA de prueba no tiene proyectos: la actividad queda sin proyecto.'
                  : 'No hay proyectos tuyos en la rutina de esta semana.'
              }}
            </small>
          }
        </label>
      }

      @if (conDetalle()) {
        <label class="c-campo">
          <span>Detalle (opcional)</span>
          <textarea class="c-input" maxlength="2000" [(ngModel)]="detalle"></textarea>
        </label>
      }

      @if (errorLocal() ?? error(); as e) {
        <app-aviso-error [error]="e" />
      }

      <div class="acciones">
        <button type="button" class="c-boton" [disabled]="guardando()" (click)="guardar()">
          {{ guardando() ? 'Guardando…' : textoGuardar() }}
        </button>
        <button type="button" class="c-boton c-boton--secundario" (click)="cancelar.emit()">Cancelar</button>
      </div>
    </div>
  `,
})
export class FormActividadComponent {
  readonly proyectos = input<ProyectoDelCsa[]>([]);
  /** Si la actividad hereda el proyecto (instancia de proyecto), se muestra fijo. */
  readonly proyectoFijo = input<{ proyecto: string; cliente: string | null } | null>(null);
  /** Si la instancia es de un cliente, solo se ofrecen los proyectos de ese cliente. */
  readonly clienteFiltro = input<string | null>(null);
  readonly esPrueba = input(false);
  readonly conDetalle = input(false);
  readonly guardando = input(false);
  readonly error = input<ErrorConsola | null>(null);
  readonly textoGuardar = input('Guardar actividad');

  readonly enviar = output<DatosActividad>();
  readonly cancelar = output<void>();

  protected readonly roles = ROLES_RESPONSABLE;
  protected titulo = '';
  protected metricaExito = '';
  protected responsableRol = '';
  protected vence = '';
  protected detalle = '';
  protected proyectoId = '';
  protected readonly responsableId = signal<string | null>(null);
  protected readonly errorLocal = signal<ErrorConsola | null>(null);

  protected readonly opcionesProyecto = computed(() => {
    const cliente = this.clienteFiltro();
    const todos = this.proyectos();
    return cliente ? todos.filter(p => p.clienteNombre === cliente) : todos;
  });

  private readonly campoTitulo = viewChild<ElementRef<HTMLInputElement>>('campoTitulo');

  constructor() {
    afterNextRender(() => this.campoTitulo()?.nativeElement.focus());
  }

  protected guardar(): void {
    const invalido = validarActividad({
      titulo: this.titulo,
      metricaExito: this.metricaExito,
      responsableRol: this.responsableRol,
      vence: this.vence,
    });
    if (invalido) {
      this.errorLocal.set({ tipo: 'validacion', titulo: 'Falta un dato', mensaje: invalido });
      return;
    }
    this.errorLocal.set(null);
    this.enviar.emit({
      titulo: conPrefijoPrueba(this.titulo, this.esPrueba()),
      metricaExito: this.metricaExito.trim(),
      responsableRol: this.responsableRol,
      responsableId: this.responsableId(),
      vence: this.vence,
      detalle: this.conDetalle() ? textoONulo(this.detalle) : null,
      proyecto: this.opcionesProyecto().find(p => p.proyectoId === this.proyectoId) ?? null,
    });
  }
}
