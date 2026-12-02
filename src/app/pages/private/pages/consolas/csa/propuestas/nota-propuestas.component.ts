import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { etiquetaFechaHora } from '../../nucleo/semana';
import { FilaEvidenciaComponent } from './fila-evidencia.component';
import { TarjetaPropuestaComponent } from './tarjeta-propuesta.component';
import type { Cartera, GrupoNota, OpcionInstancia } from './propuestas.logica';

/** Las propuestas de una nota de Gemini: su evidencia y sus compromisos. */
@Component({
  selector: 'app-nota-propuestas',
  imports: [FilaEvidenciaComponent, TarjetaPropuestaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .nota {
      margin-bottom: 20px;
    }
    .cabeza {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .titulo {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
    }
    .fecha {
      font-size: 13px;
      color: var(--c-acero);
    }
    .acciones {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
    .detenido {
      margin: 12px 0 0;
    }
  `,
  template: `
    <section class="c-tarjeta nota">
      <header class="cabeza">
        <div>
          <h3 class="titulo">{{ grupo().documentoTitulo }}</h3>
          <span class="fecha">
            @if (grupo().interna) {
              Junta interna de Revo
              @if (fecha()) {
                ·
              }
            }
            @if (fecha(); as f) {
              Reunión del {{ f }}
            }
          </span>
        </div>
        <div class="acciones">
          <a class="c-boton c-boton--secundario c-boton--chico" [href]="grupo().documentoUrl" target="_blank" rel="noopener noreferrer">
            Abrir nota
          </a>
          @if (editable()) {
            <button type="button" class="c-boton c-boton--chico" [disabled]="procesando()" (click)="aceptarTodo()">
              {{ procesando() ? 'Aceptando…' : 'Aceptar todo' }}
            </button>
          }
        </div>
      </header>

      @if (detenidoEn(); as d) {
        <p class="c-nota c-nota--fuerte detenido">
          <span class="c-nota__tag">Aceptar todo</span>
          Se detuvo en {{ d }}. Lo anterior ya quedó aceptado; revisa el aviso en esa parte.
        </p>
      }

      <app-fila-evidencia
        [grupo]="grupo()"
        [editable]="editable()"
        [opciones]="opcionesEvidencia()"
        [etiquetaInstancia]="etiquetaInstancia()"
        (cambio)="cambio.emit()"
      />

      @for (a of grupo().actividades; track a.id) {
        <app-tarjeta-propuesta
          [propuesta]="a"
          [editable]="editable()"
          [instancias]="instanciasLigables()"
          [etiquetaInstancia]="etiquetaInstancia()"
          [cartera]="cartera()"
          [esPrueba]="esPrueba()"
          (cambio)="cambio.emit()"
        />
      } @empty {
        <p class="c-vacio">Esta nota no trae compromisos propuestos.</p>
      }
    </section>
  `,
})
export class NotaPropuestasComponent {
  readonly grupo = input.required<GrupoNota>();
  readonly editable = input(false);
  readonly instanciasLigables = input<OpcionInstancia[]>([]);
  readonly opcionesEvidencia = input<OpcionInstancia[]>([]);
  readonly etiquetaInstancia = input<(id: string | null) => string>(id => id ?? '');
  readonly cartera = input<Cartera>({ proyectos: [], clientes: [] });
  readonly esPrueba = input(false);

  readonly cambio = output<void>();

  protected readonly procesando = signal(false);
  protected readonly detenidoEn = signal<string | null>(null);
  protected readonly fecha = computed(() => {
    const f = this.grupo().reunionFecha;
    return f ? etiquetaFechaHora(f) : '';
  });

  private readonly filaEvidencia = viewChild(FilaEvidenciaComponent);
  private readonly tarjetas = viewChildren(TarjetaPropuestaComponent);

  /** Evidencia primero y luego cada compromiso, en orden; se detiene en el primer error. */
  protected async aceptarTodo(): Promise<void> {
    this.procesando.set(true);
    this.detenidoEn.set(null);
    const evidencia = this.filaEvidencia();
    if (evidencia && !(await evidencia.aceptar({ silencioso: true }))) {
      this.detenidoEn.set('la evidencia');
    } else {
      const tarjetas = this.tarjetas();
      for (let i = 0; i < tarjetas.length; i++) {
        const tarjeta = tarjetas[i];
        if (!(await tarjeta.aceptar({ silencioso: true }))) {
          const motivo = tarjeta.incompleta() ? ' (le faltan responsable, fecha o métrica)' : '';
          this.detenidoEn.set(`el compromiso ${i + 1} de ${tarjetas.length}: «${tarjeta.titulo()}»${motivo}`);
          break;
        }
      }
    }
    this.procesando.set(false);
    this.cambio.emit();
  }
}
