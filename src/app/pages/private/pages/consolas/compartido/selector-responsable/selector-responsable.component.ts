import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ResponsablesService } from '../responsables.service';
import { AvisoErrorComponent } from '../aviso-error/aviso-error.component';
import type { ErrorConsola } from '../../nucleo/errores';
import { textoONulo } from '../../nucleo/formularios';
import { TIPOS_RESPONSABLE, conPrefijoPrueba, esDePrueba, validarResponsable } from '../form-actividad/actividad.logica';

const NUEVA = '__nueva__';

/**
 * Elige la persona responsable de una actividad, o da de alta una nueva
 * (nombre, tipo, organización y puesto; nunca correo ni teléfono).
 * Las personas "[PRUEBA] …" solo las ve el CSA de prueba.
 */
@Component({
  selector: 'app-selector-responsable',
  imports: [FormsModule, AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .nueva {
      border: 1px solid var(--c-borde);
      border-radius: 8px;
      padding: 12px;
      margin-bottom: 10px;
    }
    .fila {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .acciones {
      display: flex;
      gap: 10px;
    }
  `,
  template: `
    <label class="c-campo">
      <span>Persona responsable (opcional)</span>
      <select
        class="c-input"
        [ngModel]="seleccion()"
        (ngModelChange)="alCambiar($event)"
        [disabled]="deshabilitado()"
      >
        <option value="">Sin persona</option>
        @for (r of opciones(); track r.id) {
          <option [value]="r.id">{{ r.nombre }}{{ r.organizacion ? ' — ' + r.organizacion : '' }}</option>
        }
        <option [value]="nueva">+ Nueva persona…</option>
      </select>
    </label>

    @if (servicio.error(); as e) {
      <app-aviso-error [error]="e" [reintentable]="true" (reintentar)="servicio.recargar()" />
    }

    @if (creando()) {
      <div class="nueva">
        <div class="fila">
          <label class="c-campo">
            <span>Nombre</span>
            <input class="c-input" type="text" maxlength="120" [(ngModel)]="nombre" />
          </label>
          <label class="c-campo">
            <span>De qué lado</span>
            <select class="c-input" [(ngModel)]="tipo">
              <option value="" disabled>Elige</option>
              @for (t of tipos; track t.valor) {
                <option [value]="t.valor">{{ t.etiqueta }}</option>
              }
            </select>
          </label>
        </div>
        <div class="fila">
          <label class="c-campo">
            <span>Organización (opcional)</span>
            <input class="c-input" type="text" maxlength="120" [(ngModel)]="organizacion" />
          </label>
          <label class="c-campo">
            <span>Puesto (opcional)</span>
            <input class="c-input" type="text" maxlength="120" [(ngModel)]="puesto" />
          </label>
        </div>
        @if (esPrueba()) {
          <p class="c-vacio">Se guarda con el prefijo [PRUEBA].</p>
        }
        @if (errorAlta(); as e) {
          <app-aviso-error [error]="e" />
        }
        <div class="acciones">
          <button type="button" class="c-boton c-boton--chico" [disabled]="guardando()" (click)="agregar()">
            {{ guardando() ? 'Guardando…' : 'Agregar persona' }}
          </button>
          <button type="button" class="c-boton c-boton--secundario c-boton--chico" (click)="cancelarAlta()">
            Cancelar
          </button>
        </div>
      </div>
    }
  `,
})
export class SelectorResponsableComponent {
  protected readonly servicio = inject(ResponsablesService);

  readonly valor = model<string | null>(null);
  readonly esPrueba = input(false);
  readonly deshabilitado = input(false);

  protected readonly nueva = NUEVA;
  protected readonly tipos = TIPOS_RESPONSABLE;
  protected readonly creando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly errorAlta = signal<ErrorConsola | null>(null);
  protected nombre = '';
  protected tipo = '';
  protected organizacion = '';
  protected puesto = '';

  protected readonly seleccion = computed(() => (this.creando() ? NUEVA : (this.valor() ?? '')));

  protected readonly opciones = computed(() => {
    const todos = this.servicio.lista();
    if (this.esPrueba()) return todos;
    const elegido = this.valor();
    return todos.filter(r => !esDePrueba(r.nombre) || r.id === elegido);
  });

  constructor() {
    void this.servicio.asegurar();
  }

  protected alCambiar(valor: string): void {
    if (valor === NUEVA) {
      this.creando.set(true);
      return;
    }
    this.creando.set(false);
    this.valor.set(valor || null);
  }

  protected cancelarAlta(): void {
    this.creando.set(false);
    this.errorAlta.set(null);
  }

  protected async agregar(): Promise<void> {
    const invalido = validarResponsable({ nombre: this.nombre, tipo: this.tipo });
    if (invalido) {
      this.errorAlta.set({ tipo: 'validacion', titulo: 'Falta un dato', mensaje: invalido });
      return;
    }
    this.guardando.set(true);
    this.errorAlta.set(null);
    const r = await this.servicio.crear({
      nombre: conPrefijoPrueba(this.nombre, this.esPrueba()),
      tipo: this.tipo,
      organizacion: textoONulo(this.organizacion),
      puesto: textoONulo(this.puesto),
    });
    this.guardando.set(false);
    if (!r.ok) {
      this.errorAlta.set(r.error);
      return;
    }
    this.valor.set(r.datos.id);
    this.creando.set(false);
    this.nombre = '';
    this.tipo = '';
    this.organizacion = '';
    this.puesto = '';
  }
}
