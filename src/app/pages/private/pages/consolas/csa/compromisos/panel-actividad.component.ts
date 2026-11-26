import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActividadesRepo, type Actividad } from '../../datos/actividades.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { etiquetaDia } from '../../nucleo/semana';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { SelectorResponsableComponent } from '../../compartido/selector-responsable/selector-responsable.component';
import { ROLES_RESPONSABLE, etiquetaRol, etiquetaTipo } from '../../compartido/form-actividad/actividad.logica';
import {
  ESTATUS_ASIGNABLES,
  diferencias,
  etiquetaEstatus,
  formDesde,
  subtitulo,
  validarCambios,
  type FormCambios,
} from './compromisos.logica';

/**
 * Detalle y edición de una actividad: estado, fecha, responsable, evidencia y
 * detalle. La acción y la métrica no se editan. Sin cancelar (decisión 8).
 * Nada es optimista: se pinta la fila que regresa la base.
 */
@Component({
  selector: 'app-panel-actividad',
  imports: [FormsModule, AvisoErrorComponent, SelectorResponsableComponent],
  templateUrl: './panel-actividad.component.html',
  styleUrl: './panel-actividad.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelActividadComponent {
  private readonly actividades = inject(ActividadesRepo);

  readonly actividad = input.required<Actividad>();
  readonly editable = input(false);
  readonly esPrueba = input(false);

  readonly cambio = output<Actividad>();

  protected readonly roles = ROLES_RESPONSABLE;
  protected readonly estatusAsignables = ESTATUS_ASIGNABLES;
  protected readonly etiquetaEstatus = etiquetaEstatus;
  protected readonly etiquetaRol = etiquetaRol;
  protected readonly etiquetaTipo = etiquetaTipo;
  protected readonly etiquetaDia = etiquetaDia;

  /** Una actividad cancelada (desde otro lado) ya no se edita aquí. */
  protected readonly sePuedeEditar = computed(() => this.editable() && this.actividad().estatus !== 'cancelada');
  protected readonly subtitulo = computed(() => subtitulo(this.actividad()));

  protected form: FormCambios = {
    estatus: '',
    vence: '',
    responsableRol: '',
    responsableId: null,
    evidenciaUrl: '',
    detalle: '',
  };
  protected readonly responsableId = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);
  protected readonly guardado = signal(false);

  constructor() {
    // Cada vez que llega la fila de la base, el formulario parte de ella.
    effect(() => {
      const actividad = this.actividad();
      untracked(() => {
        this.form = formDesde(actividad);
        this.responsableId.set(actividad.responsable_id);
      });
    });
  }

  protected async guardar(): Promise<void> {
    const form: FormCambios = { ...this.form, responsableId: this.responsableId() };
    const invalido = validarCambios(form);
    if (invalido) {
      this.error.set({ tipo: 'validacion', titulo: 'Falta un dato', mensaje: invalido });
      return;
    }
    const cambios = diferencias(this.actividad(), form);
    if (!Object.keys(cambios).length) {
      this.error.set({ tipo: 'validacion', titulo: 'Sin cambios', mensaje: 'No hay nada nuevo que guardar.' });
      return;
    }
    this.guardando.set(true);
    this.error.set(null);
    this.guardado.set(false);
    const r = await this.actividades.actualizar(this.actividad().id, cambios);
    this.guardando.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    this.guardado.set(true);
    this.cambio.emit(r.datos);
  }
}
