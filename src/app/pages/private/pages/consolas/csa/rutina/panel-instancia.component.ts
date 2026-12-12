import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RutinaRepo, type InstanciaRutina, type ProyectoDelCsa } from '../../datos/rutina.repo';
import { ActividadesRepo, type Actividad } from '../../datos/actividades.repo';
import type { CampoError, ErrorConsola } from '../../nucleo/errores';
import { etiquetaDia, etiquetaMomento } from '../../nucleo/semana';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { ConfirmacionComponent } from '../../compartido/confirmacion/confirmacion.component';
import {
  FormActividadComponent,
  type DatosActividad,
} from '../../compartido/form-actividad/form-actividad.component';
import { etiquetaRol } from '../../compartido/form-actividad/actividad.logica';
import { disparadorDe, estatusDe, validarHecha, validarSalto, type FilaRutina } from './rutina.logica';
import { esAgrupada } from '../../nucleo/cartera';

/** Errores tras los que conviene recargar la rutina: la fila cambió o ya no se puede tocar. */
const RECARGAR_TRAS: ReadonlySet<ErrorConsola['tipo']> = new Set(['sellado', 'sin_efecto', 'duplicado']);

function errorDeFormulario(mensaje: string, campo?: CampoError): ErrorConsola {
  return { tipo: 'validacion', titulo: 'Falta un dato', mensaje, campo };
}

/**
 * Detalle de una instancia de la rutina: qué es, sus actividades derivadas y,
 * si se puede escribir, los formularios para marcarla hecha, saltarla o
 * reabrirla. Nada es optimista: se pinta la fila que regresa la base.
 */
@Component({
  selector: 'app-panel-instancia',
  imports: [FormsModule, AvisoErrorComponent, ConfirmacionComponent, FormActividadComponent],
  templateUrl: './panel-instancia.component.html',
  styleUrl: './panel-instancia.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelInstanciaComponent {
  private readonly rutina = inject(RutinaRepo);
  private readonly actividades = inject(ActividadesRepo);

  readonly fila = input.required<FilaRutina>();
  readonly editable = input(false);
  /** Hecha, del CSA dueño y en la semana en curso. */
  readonly reabrible = input(false);
  /** Proyectos del CSA para la actividad derivada (vacío para el CSA de prueba). */
  readonly proyectos = input<ProyectoDelCsa[]>([]);
  readonly esPrueba = input(false);
  /** Va a `actividades.creado_por`, ej. 'csa:PRUEBA'. */
  readonly creadoPor = input.required<string>();

  readonly cambio = output<InstanciaRutina>();
  readonly nuevaDerivada = output<Actividad>();
  readonly recargar = output<void>();

  protected readonly instancia = computed(() => this.fila().instancia);
  protected readonly catalogo = computed(() => this.fila().catalogo);
  protected readonly derivadas = computed(() => this.fila().derivadas);
  protected readonly estatus = computed(() => estatusDe(this.instancia()));
  protected readonly esDiaria = computed(() => this.catalogo()?.cadencia === 'diaria');
  /** Por evento: qué la provocó (null en las generadas). */
  protected readonly disparador = computed(() => disparadorDe(this.instancia().disparador));
  protected readonly hechaEn = computed(() => {
    const iso = this.instancia().hecha_en;
    return iso ? etiquetaMomento(iso) : '';
  });
  /** Reunión agrupada: cubre varios proyectos (`proyecto_ids`) y su nombre es el de la reunión. */
  protected readonly agrupada = computed(() => esAgrupada(this.instancia()));
  /**
   * Una instancia de un solo proyecto hereda su proyecto; no se elige otro. El
   * nombre sale de la cartera si se conoce (una regla puede ponerle nombre propio
   * a la reunión), si no, el de la fila.
   */
  protected readonly proyectoFijo = computed(() => {
    const i = this.instancia();
    if (this.agrupada() || !i.proyecto_nombre) return null;
    const enCartera = this.proyectos().find(p => p.proyectoId === i.proyecto_id);
    return { proyecto: enCartera?.proyectoNombre ?? i.proyecto_nombre, cliente: i.cliente_nombre };
  });
  /** Proyectos que se ofrecen: en una reunión agrupada, solo los que cubre (o ninguno). */
  protected readonly opcionesProyecto = computed(() => {
    const i = this.instancia();
    if (!this.agrupada()) return this.proyectos();
    const ids = new Set(i.proyecto_ids ?? []);
    return this.proyectos().filter(p => ids.has(p.proyectoId));
  });

  protected readonly etiquetaDia = etiquetaDia;
  protected readonly etiquetaRol = etiquetaRol;

  // Cierre (hecha / saltada / reabrir).
  protected modo: 'evidencia' | 'sin_hallazgos' = 'evidencia';
  protected evidenciaUrl = '';
  protected justificacion = '';
  protected motivoSalto = '';
  protected readonly guardandoCierre = signal(false);
  protected readonly errorCierre = signal<ErrorConsola | null>(null);
  protected readonly confirmandoReabrir = signal(false);

  // Actividad derivada.
  protected readonly formDerivadaAbierto = signal(false);
  protected readonly guardandoDerivada = signal(false);
  protected readonly errorDerivada = signal<ErrorConsola | null>(null);

  constructor() {
    // Si la instancia ya trae evidencia (p. ej. la nota aceptada desde Propuestas),
    // el formulario de cierre arranca con esa liga.
    effect(() => {
      const i = this.instancia();
      untracked(() => {
        if (estatusDe(i) === 'pendiente' && i.evidencia_url && !this.evidenciaUrl) this.evidenciaUrl = i.evidencia_url;
      });
    });
  }

  private readonly campoUrl = viewChild<ElementRef<HTMLInputElement>>('campoUrl');
  private readonly campoJustificacion = viewChild<ElementRef<HTMLTextAreaElement>>('campoJustificacion');
  private readonly campoMotivo = viewChild<ElementRef<HTMLTextAreaElement>>('campoMotivo');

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

  protected async reabrir(): Promise<void> {
    this.confirmandoReabrir.set(false);
    const antes = this.instancia();
    const eraSaltada = estatusDe(antes) === 'saltada';
    this.guardandoCierre.set(true);
    this.errorCierre.set(null);
    const r = await this.rutina.reabrir(antes.id, eraSaltada);
    this.guardandoCierre.set(false);
    if (!r.ok) {
      this.mostrarErrorCierre(r.error);
      return;
    }
    // La base conserva la evidencia y la justificación: el formulario arranca con ellas.
    this.modo = r.datos.sin_hallazgos ? 'sin_hallazgos' : 'evidencia';
    this.evidenciaUrl = r.datos.evidencia_url ?? '';
    this.justificacion = r.datos.justificacion ?? '';
    // De una saltada, el motivo anterior se precarga para ajustarlo y volver a saltar.
    if (eraSaltada) this.motivoSalto = antes.motivo_salto ?? '';
    this.cambio.emit(r.datos);
  }

  protected readonly mensajeReabrir = computed(() =>
    this.estatus() === 'saltada'
      ? 'Vuelve a Pendiente. El motivo anterior queda escrito en el formulario para que lo ajustes y la vuelvas a saltar, o la marques hecha.'
      : 'Vuelve a Pendiente. La evidencia, la justificación y las actividades derivadas se conservan; para cerrarla otra vez se vuelve a pedir el candado.',
  );

  private mostrarErrorCierre(error: ErrorConsola): void {
    this.errorCierre.set(error);
    switch (error.campo) {
      case 'actividad':
        this.formDerivadaAbierto.set(true);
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

  protected async crearDerivada(datos: DatosActividad): Promise<void> {
    const i = this.instancia();
    const fijo = this.proyectoFijo();
    this.guardandoDerivada.set(true);
    this.errorDerivada.set(null);
    const r = await this.actividades.crear(
      {
        titulo: datos.titulo,
        metricaExito: datos.metricaExito,
        responsableRol: datos.responsableRol,
        responsableId: datos.responsableId,
        vence: datos.vence,
        detalle: null,
        origen: 'rutina',
        instanciaId: i.id,
        csaNombre: i.csa_nombre,
        // La instancia de un proyecto manda; en las demás (cliente, cartera o
        // reunión agrupada) aplica el proyecto elegido, o ninguno.
        ...(fijo
          ? { proyectoId: i.proyecto_id, proyectoNombre: fijo.proyecto }
          : { proyectoId: datos.proyecto?.proyectoId ?? null, proyectoNombre: datos.proyecto?.proyectoNombre ?? null }),
        clienteNombre: i.cliente_nombre ?? datos.proyecto?.clienteNombre ?? null,
      },
      this.creadoPor(),
    );
    this.guardandoDerivada.set(false);
    if (!r.ok) {
      this.errorDerivada.set(r.error);
      return;
    }
    this.nuevaDerivada.emit(r.datos);
    this.formDerivadaAbierto.set(false);
    // Si el candado había frenado el cierre, ese aviso ya no aplica.
    if (this.errorCierre()?.campo === 'actividad') this.errorCierre.set(null);
  }

  protected cerrarFormDerivada(): void {
    this.formDerivadaAbierto.set(false);
    this.errorDerivada.set(null);
  }

  /** Enfoca después de pintar (el campo puede aparecer en este mismo ciclo). */
  private enfocar(obtener: () => ElementRef<HTMLElement> | undefined): void {
    setTimeout(() => obtener()?.nativeElement.focus());
  }
}
