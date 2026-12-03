import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PropuestasRepo } from '../../datos/propuestas.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import type { GrupoNota, OpcionInstancia } from './propuestas.logica';

function errorLocal(mensaje: string): ErrorConsola {
  return { tipo: 'validacion', titulo: 'Falta un dato', mensaje };
}

/**
 * La nota como evidencia de una instancia de la rutina. La evidencia siempre es
 * la liga de la nota: aquí solo se elige de qué instancia. Aceptarla no marca
 * la instancia como hecha; eso se hace en Rutina, con el candado.
 */
@Component({
  selector: 'app-fila-evidencia',
  imports: [FormsModule, AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .evidencia {
      background: var(--c-panel);
      border-radius: 6px;
      padding: 12px 14px;
      margin-top: 12px;
    }
    .linea {
      margin: 0 0 8px;
      font-size: 14px;
    }
    .fila {
      display: flex;
      align-items: flex-end;
      gap: 10px;
      flex-wrap: wrap;
    }
    .fila .c-campo {
      min-width: 280px;
      margin: 0;
    }
    .ayuda {
      margin: 8px 0 0;
      font-size: 12px;
      color: var(--c-acero);
    }
    .descarte {
      margin-top: 10px;
    }
    app-aviso-error {
      display: block;
      margin-top: 10px;
    }
  `,
  template: `
    <div class="evidencia">
      @if (grupo().evidencia; as ev) {
        <p class="linea"><span class="c-label">Evidencia de</span><br /><strong>{{ etiquetaInstancia()(ev.instancia_id) }}</strong></p>
        @if (editable()) {
          <div class="fila">
            <label class="c-campo">
              <span>Cambiar la instancia</span>
              <select
                class="c-input"
                [disabled]="ocupado()"
                [ngModel]="ev.instancia_id ?? ''"
                (ngModelChange)="cambiarInstancia($event)"
              >
                @if (ev.instancia_id && !enLista(ev.instancia_id)) {
                  <option [value]="ev.instancia_id">{{ etiquetaInstancia()(ev.instancia_id) }}</option>
                }
                @for (o of opciones(); track o.id) {
                  <option [value]="o.id">{{ o.etiqueta }}</option>
                }
              </select>
            </label>
            <button type="button" class="c-boton c-boton--chico" [disabled]="ocupado()" (click)="aceptar()">Aceptar</button>
            <button type="button" class="c-boton c-boton--secundario c-boton--chico" [disabled]="ocupado()" (click)="descartando.set(true)">
              Descartar
            </button>
          </div>
          @if (descartando()) {
            <div class="descarte">
              <label class="c-campo">
                <span>Motivo del descarte</span>
                <textarea class="c-input" maxlength="1000" [(ngModel)]="motivo"></textarea>
              </label>
              <div class="fila">
                <button type="button" class="c-boton c-boton--chico" [disabled]="ocupado()" (click)="descartar()">Descartar evidencia</button>
                <button type="button" class="c-boton c-boton--secundario c-boton--chico" (click)="descartando.set(false)">Cancelar</button>
              </div>
            </div>
          }
          <p class="ayuda">
            Aceptar pone la liga de la nota como evidencia de esa instancia. No la marca hecha: eso se hace en Rutina.
          </p>
        }
      } @else {
        @if (grupo().interna) {
          <p class="linea">Junta interna de Revo — sus compromisos van a Compromisos como sueltos.</p>
        } @else {
          <p class="linea">Reunión fuera de tu rutina — sus compromisos van a Compromisos.</p>
        }
        @if (editable()) {
          @if (eligiendo()) {
            <div class="fila">
              <label class="c-campo">
                <span>Usar como evidencia de</span>
                <select class="c-input" [(ngModel)]="instanciaElegida">
                  <option value="" disabled>Elige una instancia</option>
                  @for (o of opciones(); track o.id) {
                    <option [value]="o.id">{{ o.etiqueta }}</option>
                  }
                </select>
              </label>
              <button type="button" class="c-boton c-boton--chico" [disabled]="ocupado()" (click)="usarComoEvidencia()">Usar</button>
              <button type="button" class="c-boton c-boton--secundario c-boton--chico" (click)="eligiendo.set(false)">Cancelar</button>
            </div>
            @if (!opciones().length) {
              <p class="ayuda">No hay instancias de esta semana pendientes y sin evidencia.</p>
            }
          } @else {
            <button type="button" class="c-boton c-boton--secundario c-boton--chico" (click)="eligiendo.set(true)">
              Usar como evidencia de…
            </button>
          }
        }
      }
      @if (error(); as e) {
        <app-aviso-error [error]="e" />
      }
    </div>
  `,
})
export class FilaEvidenciaComponent {
  private readonly repo = inject(PropuestasRepo);

  readonly grupo = input.required<GrupoNota>();
  readonly editable = input(false);
  /** Instancias de la semana en curso, pendientes y sin evidencia. */
  readonly opciones = input<OpcionInstancia[]>([]);
  readonly etiquetaInstancia = input<(id: string | null) => string>(id => id ?? '');

  readonly cambio = output<void>();

  protected readonly ocupado = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);
  protected readonly descartando = signal(false);
  protected readonly eligiendo = signal(false);
  protected motivo = '';
  protected instanciaElegida = '';

  private readonly idsOpciones = computed(() => new Set(this.opciones().map(o => o.id)));

  protected enLista(id: string): boolean {
    return this.idsOpciones().has(id);
  }

  protected async cambiarInstancia(instanciaId: string): Promise<void> {
    const ev = this.grupo().evidencia;
    if (!ev || !instanciaId || instanciaId === ev.instancia_id) return;
    await this.ejecutar(() => this.repo.editar(ev.id, { instancia_id: instanciaId }));
  }

  protected async usarComoEvidencia(): Promise<void> {
    if (!this.instanciaElegida) {
      this.error.set(errorLocal('Elige de qué instancia es evidencia esta nota.'));
      return;
    }
    // Lo acordado en conversación sin nota no tiene liga que usar como evidencia.
    const documentoId = this.grupo().documentoId;
    if (!documentoId) return;
    const ok = await this.ejecutar(() => this.repo.evidenciaDeNota(documentoId, this.instanciaElegida));
    if (ok) this.eligiendo.set(false);
  }

  /** Acepta la evidencia, si la hay. Sin evidencia no hay nada que aceptar: regresa true. */
  async aceptar(opciones: { silencioso?: boolean } = {}): Promise<boolean> {
    const ev = this.grupo().evidencia;
    if (!ev) return true;
    return this.ejecutar(() => this.repo.aceptar(ev.id, null), opciones.silencioso);
  }

  protected async descartar(): Promise<void> {
    const ev = this.grupo().evidencia;
    if (!ev) return;
    if (!this.motivo.trim()) {
      this.error.set(errorLocal('Escribe el motivo del descarte.'));
      return;
    }
    await this.ejecutar(() => this.repo.descartar(ev.id, this.motivo.trim()));
  }

  private async ejecutar(
    accion: () => Promise<{ ok: true } | { ok: false; error: ErrorConsola }>,
    silencioso = false,
  ): Promise<boolean> {
    this.ocupado.set(true);
    this.error.set(null);
    const r = await accion();
    this.ocupado.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      return false;
    }
    if (!silencioso) this.cambio.emit();
    return true;
  }
}
