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
import { ConfiguracionRepo, type ResultadoGuardar } from '../../datos/configuracion.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { textoONulo } from '../../nucleo/formularios';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import {
  borradorDesdeReglas,
  cadenciasDeCliente,
  cadenciasDeReunion,
  nombreAutomatico,
  reunionVacia,
  reunionesDesdeBorrador,
  siguenConSuReunion,
  usadosFueraDe,
  validarBorrador,
  type BorradorReuniones,
  type ModoReuniones,
  type ProyectoDeCliente,
  type ReunionBorrador,
} from './configuracion.logica';

export interface ElementoAjuste {
  catalogoId: string;
  nombre: string;
  cadenciaCatalogo: string;
}

interface ResultadoDestino {
  catalogoId: string;
  nombre: string;
  ok: boolean;
  texto: string;
  error?: ErrorConsola;
}

function describir(r: ResultadoGuardar): string {
  const partes = [
    r.guardadas ? `${r.guardadas} ${r.guardadas === 1 ? 'regla' : 'reglas'}` : 'vuelve al estándar',
    r.reemplazadas ? `reemplazó ${r.reemplazadas}` : null,
    r.desdeSemana ? `aplica desde ${r.desdeSemana}` : null,
  ];
  return `Guardado: ${partes.filter(Boolean).join(' · ')}.`;
}

/**
 * "Ajustar reuniones" de un elemento por proyecto, para un cliente de un CSA.
 * Se precarga con las reglas vigentes (`rutina_config`), no con el plan. Guarda
 * con consolas_config_guardar, una vez por elemento (el de la tarjeta y los de
 * "Aplicar también a"), y reporta cada resultado. Si algo falla se queda abierto.
 */
@Component({
  selector: 'app-ajustar-reuniones',
  imports: [FormsModule, AvisoErrorComponent],
  templateUrl: './ajustar-reuniones.component.html',
  styleUrl: './ajustar-reuniones.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AjustarReunionesComponent {
  private readonly repo = inject(ConfiguracionRepo);

  readonly usuarioId = input.required<string>();
  readonly csaNombre = input.required<string>();
  readonly elemento = input.required<ElementoAjuste>();
  readonly desarrolladorId = input.required<string>();
  readonly clienteNombre = input.required<string>();
  /** Proyectos del cliente en la cartera del CSA (consolas_config_cartera). */
  readonly proyectos = input.required<ProyectoDeCliente[]>();
  /** Los demás elementos por proyecto, para "Aplicar también a". */
  readonly otros = input<{ catalogoId: string; nombre: string }[]>([]);
  /** Semana desde la que aplican los cambios. */
  readonly desde = input.required<string>();

  /** Todo se guardó: la pantalla cierra, avisa y recarga. Trae `desde_semana`. */
  readonly guardado = output<string>();
  /** Se guardó una parte: la pantalla recarga sin cerrar. */
  readonly cambio = output<void>();
  readonly cerrar = output<void>();

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<ErrorConsola | null>(null);
  protected readonly borrador = signal<BorradorReuniones>({ modo: 'estandar', cadenciaCliente: 'semanal', reuniones: [], sinReunion: [] });
  /** Ids de las reglas vigentes que no están en la cartera (proyecto que ya no lleva el CSA). */
  private readonly fueraDeCartera = signal<string[]>([]);
  protected readonly aplicarA = signal<ReadonlySet<string>>(new Set());
  protected motivo = '';
  protected readonly guardando = signal(false);
  protected readonly errorLocal = signal<ErrorConsola | null>(null);
  protected readonly resultados = signal<ResultadoDestino[]>([]);
  /** catalogo_id → `p_reuniones` (JSON) ya guardado en este diálogo: no se vuelve a mandar igual. */
  private readonly guardadosCon = new Map<string, string>();

  protected readonly titulo = computed(() => `${this.elemento().nombre} · ${this.clienteNombre()} · ${this.csaNombre()}`);
  protected readonly lista = computed<ProyectoDeCliente[]>(() => [
    ...this.proyectos(),
    ...this.fueraDeCartera().map(id => ({ id, nombre: 'Proyecto fuera de la cartera' })),
  ]);
  protected readonly cadenciasReunion = computed(() => cadenciasDeReunion(this.elemento().cadenciaCatalogo));
  protected readonly cadenciasCliente = computed(() => cadenciasDeCliente(this.elemento().cadenciaCatalogo));
  protected readonly siguen = computed(() => {
    const nombres = siguenConSuReunion(this.borrador(), this.lista()).map(p => p.nombre);
    return nombres.length ? nombres.join(', ') : 'ninguno';
  });
  protected readonly algunoGuardado = computed(() => this.resultados().some(r => r.ok));

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    afterNextRender(() => {
      this.dialogo().nativeElement.showModal();
      void this.cargar();
    });
  }

  protected async cargar(): Promise<void> {
    this.cargando.set(true);
    this.errorCarga.set(null);
    const r = await this.repo.reglasVigentes(this.usuarioId(), this.elemento().catalogoId, this.desarrolladorId());
    this.cargando.set(false);
    if (!r.ok) {
      this.errorCarga.set(r.error);
      return;
    }
    const borrador = borradorDesdeReglas(r.datos, this.elemento().cadenciaCatalogo);
    const conocidos = new Set(this.proyectos().map(p => p.id));
    const usados = [...borrador.reuniones.flatMap(x => x.proyectoIds), ...borrador.sinReunion];
    this.fueraDeCartera.set([...new Set(usados.filter(id => !conocidos.has(id)))]);
    this.borrador.set(borrador);
  }

  // ─── Edición del borrador ───────────────────────────────────────────────

  protected elegirModo(modo: ModoReuniones): void {
    this.borrador.update(b => {
      const siguiente = { ...b, modo };
      // Al pasar a "Personalizada" sin reuniones, se arranca con la primera.
      if (modo === 'personalizada' && !b.reuniones.length) {
        siguiente.reuniones = [reunionVacia(this.elemento().cadenciaCatalogo)];
      }
      return siguiente;
    });
    this.errorLocal.set(null);
  }

  protected cambiarCadenciaCliente(cadencia: string): void {
    this.borrador.update(b => ({ ...b, cadenciaCliente: cadencia }));
  }

  protected agregarReunion(): void {
    this.borrador.update(b => ({ ...b, reuniones: [...b.reuniones, reunionVacia(this.elemento().cadenciaCatalogo)] }));
  }

  protected quitarReunion(indice: number): void {
    this.borrador.update(b => ({ ...b, reuniones: b.reuniones.filter((_, i) => i !== indice) }));
  }

  private cambiarReunion(indice: number, cambio: Partial<ReunionBorrador>): void {
    this.borrador.update(b => ({ ...b, reuniones: b.reuniones.map((r, i) => (i === indice ? { ...r, ...cambio } : r)) }));
  }

  protected alternarProyecto(indice: number, id: string): void {
    const actual = this.borrador().reuniones[indice];
    if (!actual) return;
    const proyectoIds = actual.proyectoIds.includes(id) ? actual.proyectoIds.filter(x => x !== id) : [...actual.proyectoIds, id];
    this.cambiarReunion(indice, { proyectoIds });
  }

  protected cambiarEtiqueta(indice: number, etiqueta: string): void {
    this.cambiarReunion(indice, { etiqueta });
  }

  protected cambiarCadencia(indice: number, cadencia: string): void {
    this.cambiarReunion(indice, { cadencia });
  }

  protected alternarSinReunion(id: string): void {
    this.borrador.update(b => ({
      ...b,
      sinReunion: b.sinReunion.includes(id) ? b.sinReunion.filter(x => x !== id) : [...b.sinReunion, id],
    }));
  }

  protected alternarAplicar(catalogoId: string): void {
    this.aplicarA.update(actual =>
      actual.has(catalogoId) ? new Set([...actual].filter(id => id !== catalogoId)) : new Set([...actual, catalogoId]),
    );
  }

  // ─── Ayudas de la plantilla ─────────────────────────────────────────────

  /** El proyecto está en otra reunión (o en "Sin reunión"): se deshabilita aquí. */
  protected usadoFuera(indice: number, id: string): boolean {
    return usadosFueraDe(this.borrador(), indice).has(id);
  }

  protected nombreAuto(r: ReunionBorrador): string {
    return nombreAutomatico(r.proyectoIds, this.lista(), this.clienteNombre()) || 'Se nombra sola al elegir proyectos';
  }

  // ─── Guardar ────────────────────────────────────────────────────────────

  protected async guardar(): Promise<void> {
    const borrador = this.borrador();
    const invalido = validarBorrador(borrador);
    if (invalido) {
      this.errorLocal.set({ tipo: 'validacion', titulo: 'Falta un dato', mensaje: invalido });
      return;
    }
    this.errorLocal.set(null);
    const reuniones = reunionesDesdeBorrador(borrador, this.lista());
    const clave = JSON.stringify(reuniones);
    const destinos = [
      { catalogoId: this.elemento().catalogoId, nombre: this.elemento().nombre },
      ...this.otros().filter(o => this.aplicarA().has(o.catalogoId)),
    ];

    this.guardando.set(true);
    const resultados: ResultadoDestino[] = [];
    let desde = '';
    for (const d of destinos) {
      if (this.guardadosCon.get(d.catalogoId) === clave) {
        resultados.push({ ...d, ok: true, texto: 'Ya estaba guardado.' });
        continue;
      }
      const r = await this.repo.guardar({
        usuarioId: this.usuarioId(),
        catalogoId: d.catalogoId,
        desarrolladorId: this.desarrolladorId(),
        reuniones,
        motivo: textoONulo(this.motivo),
      });
      if (r.ok) {
        this.guardadosCon.set(d.catalogoId, clave);
        desde ||= r.datos.desdeSemana;
        resultados.push({ ...d, ok: true, texto: describir(r.datos) });
      } else {
        resultados.push({ ...d, ok: false, texto: 'No se guardó.', error: r.error });
      }
    }
    this.guardando.set(false);
    this.resultados.set(resultados);

    if (resultados.every(r => r.ok)) {
      this.guardado.emit(desde || this.desde());
      return;
    }
    if (resultados.some(r => r.ok)) this.cambio.emit();
  }

  protected cancelar(): void {
    if (!this.guardando()) this.cerrar.emit();
  }
}
