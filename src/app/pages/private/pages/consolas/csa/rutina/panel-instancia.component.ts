import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RutinaRepo, type InstanciaRutina } from '../../datos/rutina.repo';
import { ActividadesRepo, type ActividadDerivada } from '../../datos/actividades.repo';
import type { CampoError, ErrorConsola } from '../../nucleo/errores';
import { etiquetaDia, etiquetaMomento } from '../../nucleo/semana';
import { PREFIJO_PRUEBA } from '../../nucleo/tipos';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import {
  ROLES_RESPONSABLE,
  estatusDe,
  tituloFinal,
  validarDerivada,
  validarHecha,
  validarSalto,
  type FilaRutina,
} from './rutina.logica';

/** Errores tras los que conviene recargar la rutina: la fila cambió o ya no se puede tocar. */
const RECARGAR_TRAS: ReadonlySet<ErrorConsola['tipo']> = new Set(['sellado', 'sin_efecto', 'duplicado']);

function errorDeFormulario(mensaje: string, campo?: CampoError): ErrorConsola {
  return { tipo: 'validacion', titulo: 'Falta un dato', mensaje, campo };
}

/**
 * Detalle de una instancia de la rutina: qué es, sus actividades derivadas y,
 * si se puede escribir, los formularios para marcarla hecha o saltarla.
 * Nada es optimista: se pinta la fila que regresa la base.
 */
@Component({
  selector: 'app-panel-instancia',
  imports: [FormsModule, AvisoErrorComponent],
  templateUrl: './panel-instancia.component.html',
  styleUrl: './panel-instancia.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelInstanciaComponent {
  private readonly rutina = inject(RutinaRepo);
  private readonly actividades = inject(ActividadesRepo);

  readonly fila = input.required<FilaRutina>();
  readonly editable = input(false);
  readonly esPrueba = input(false);
  /** Va a `actividades.creado_por`, ej. 'csa:PRUEBA'. */
  readonly creadoPor = input.required<string>();

  readonly cambio = output<InstanciaRutina>();
  readonly nuevaDerivada = output<ActividadDerivada>();
  readonly recargar = output<void>();

  protected readonly instancia = computed(() => this.fila().instancia);
  protected readonly catalogo = computed(() => this.fila().catalogo);
  protected readonly derivadas = computed(() => this.fila().derivadas);
  protected readonly estatus = computed(() => estatusDe(this.instancia()));
  protected readonly esDiaria = computed(() => this.catalogo()?.cadencia === 'diaria');
  protected readonly hechaEn = computed(() => {
    const iso = this.instancia().hecha_en;
    return iso ? etiquetaMomento(iso) : '';
  });

  protected readonly roles = ROLES_RESPONSABLE;
  protected readonly prefijoPrueba = PREFIJO_PRUEBA;
  protected readonly etiquetaDia = etiquetaDia;

  // Cierre (hecha / saltada).
  protected modo: 'evidencia' | 'sin_hallazgos' = 'evidencia';
  protected evidenciaUrl = '';
  protected justificacion = '';
  protected motivoSalto = '';
  protected readonly guardandoCierre = signal(false);
  protected readonly errorCierre = signal<ErrorConsola | null>(null);

  // Actividad derivada.
  protected titulo = '';
  protected metricaExito = '';
  protected responsableRol = '';
  protected vence = '';
  protected readonly formDerivadaAbierto = signal(false);
  protected readonly guardandoDerivada = signal(false);
  protected readonly errorDerivada = signal<ErrorConsola | null>(null);

  private readonly campoUrl = viewChild<ElementRef<HTMLInputElement>>('campoUrl');
  private readonly campoJustificacion = viewChild<ElementRef<HTMLTextAreaElement>>('campoJustificacion');
  private readonly campoMotivo = viewChild<ElementRef<HTMLTextAreaElement>>('campoMotivo');
  private readonly campoTitulo = viewChild<ElementRef<HTMLInputElement>>('campoTitulo');

  protected etiquetaRol(valor: string | null): string {
    return this.roles.find(r => r.valor === valor)?.etiqueta ?? 'Sin responsable';
  }

  // ─── Cierre ─────────────────────────────────────────────────────────────

  protected async marcarHecha(): Promise<void> {
    const sinHallazgos = this.modo === 'sin_hallazgos';
    const invalido = validarHecha({
      modo: this.modo,
      evidenciaUrl: this.evidenciaUrl,
      justificacion: this.justificacion,
    });
    if (invalido) {
      const campo = sinHallazgos && !this.justificacion.trim() ? 'justificacion' : 'evidencia';
      this.mostrarErrorCierre(errorDeFormulario(invalido, campo));
      return;
    }
    this.guardandoCierre.set(true);
    this.errorCierre.set(null);
    const r = await this.rutina.marcarHecha(this.instancia().id, {
      evidenciaUrl: this.evidenciaUrl.trim() || undefined,
      sinHallazgos,
      justificacion: sinHallazgos ? this.justificacion.trim() : undefined,
    });
    this.guardandoCierre.set(false);
    if (r.ok) this.cambio.emit(r.datos);
    else this.mostrarErrorCierre(r.error);
  }

  protected async saltar(): Promise<void> {
    const invalido = validarSalto(this.motivoSalto);
    if (invalido) {
      this.mostrarErrorCierre(errorDeFormulario(invalido, 'motivo'));
      return;
    }
    this.guardandoCierre.set(true);
    this.errorCierre.set(null);
    const r = await this.rutina.saltar(this.instancia().id, this.motivoSalto.trim());
    this.guardandoCierre.set(false);
    if (r.ok) this.cambio.emit(r.datos);
    else this.mostrarErrorCierre(r.error);
  }

  private mostrarErrorCierre(error: ErrorConsola): void {
    this.errorCierre.set(error);
    switch (error.campo) {
      case 'actividad':
        this.abrirFormDerivada();
        break;
      case 'evidencia':
        this.enfocar(() => this.campoUrl());
        break;
      case 'justificacion':
        this.enfocar(() => this.campoJustificacion());
        break;
      case 'motivo':
        this.enfocar(() => this.campoMotivo());
        break;
    }
    if (RECARGAR_TRAS.has(error.tipo)) this.recargar.emit();
  }

  // ─── Actividad derivada ─────────────────────────────────────────────────

  protected abrirFormDerivada(): void {
    this.formDerivadaAbierto.set(true);
    this.enfocar(() => this.campoTitulo());
  }

  protected cerrarFormDerivada(): void {
    this.formDerivadaAbierto.set(false);
    this.errorDerivada.set(null);
  }

  protected async crearDerivada(): Promise<void> {
    const datos = {
      titulo: this.titulo,
      metricaExito: this.metricaExito,
      responsableRol: this.responsableRol,
      vence: this.vence,
    };
    const invalido = validarDerivada(datos);
    if (invalido) {
      this.errorDerivada.set(errorDeFormulario(invalido));
      return;
    }
    this.guardandoDerivada.set(true);
    this.errorDerivada.set(null);
    const r = await this.actividades.crearDerivada(
      this.instancia(),
      {
        ...datos,
        titulo: tituloFinal(datos.titulo, this.esPrueba()),
        metricaExito: datos.metricaExito.trim(),
      },
      this.creadoPor(),
    );
    this.guardandoDerivada.set(false);
    if (!r.ok) {
      this.errorDerivada.set(r.error);
      return;
    }
    this.nuevaDerivada.emit(r.datos);
    this.titulo = '';
    this.metricaExito = '';
    this.responsableRol = '';
    this.vence = '';
    this.formDerivadaAbierto.set(false);
    // Si el candado había frenado el cierre, ese aviso ya no aplica.
    if (this.errorCierre()?.campo === 'actividad') this.errorCierre.set(null);
  }

  // ─── Utilidades ─────────────────────────────────────────────────────────

  /** Enfoca después de pintar (el campo puede aparecer en este mismo ciclo). */
  private enfocar(obtener: () => ElementRef<HTMLElement> | undefined): void {
    setTimeout(() => obtener()?.nativeElement.focus());
  }
}
