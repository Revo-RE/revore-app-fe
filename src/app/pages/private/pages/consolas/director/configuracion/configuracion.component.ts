import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { SesionConsolaService } from '../../nucleo/sesion-consola.service';
import {
  ConfiguracionRepo,
  type ElementoCatalogo,
  type FilaPlan,
  type ProyectoCartera,
  type ReglaConfig,
} from '../../datos/configuracion.repo';
import { UsuariosRepo, type FilaDirectorio } from '../../datos/usuarios.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { ConfirmarCambioComponent } from './confirmar-cambio.component';
import { AjustarReunionesComponent, type ElementoAjuste } from './ajustar-reuniones.component';
import {
  armarTarjetas,
  csaElegido,
  csasConfigurables,
  elementosPorEvento,
  encabezadoCadencia,
  etiquetaCadencia,
  etiquetaChip,
  etiquetaOpcion,
  etiquetaOrigen,
  etiquetaUnidad,
  lineaHistorial,
  motivoNoSeGenera,
  opcionesDeFila,
  otrosElementosPorProyecto,
  reunionesDeCadencia,
  semanasDeVistaPrevia,
  tooltipOrigen,
  valorCadencia,
  type BloqueCliente,
  type CsaConfigurable,
  type ProyectoDeCliente,
  type Tarjeta,
} from './configuracion.logica';

/** Un cambio de cadencia que espera confirmación (con motivo). */
interface CambioPendiente {
  tarjeta: Tarjeta;
  fila: FilaPlan;
  valor: string;
  select: HTMLSelectElement;
  titulo: string;
  mensaje: string;
}

interface AjustePendiente {
  elemento: ElementoAjuste;
  desarrolladorId: string;
  clienteNombre: string;
  /** Proyectos del cliente en la cartera del CSA, al abrir. */
  proyectos: ProyectoDeCliente[];
  otros: { catalogoId: string; nombre: string }[];
}

/**
 * Configuración de la rutina (vista del director): qué reuniones genera el
 * sistema cada lunes para cada CSA. Muestra el plan de la próxima semana (y las
 * 3 siguientes) y guarda reglas con consolas_config_guardar. Los cambios
 * aplican desde la próxima semana; la semana en curso nunca cambia.
 */
@Component({
  selector: 'app-configuracion',
  imports: [AvisoErrorComponent, ConfirmarCambioComponent, AjustarReunionesComponent],
  templateUrl: './configuracion.component.html',
  styleUrl: './configuracion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracionComponent {
  private readonly sesion = inject(SesionConsolaService);
  private readonly repo = inject(ConfiguracionRepo);
  private readonly usuarios = inject(UsuariosRepo);
  private readonly router = inject(Router);
  private readonly parametros = toSignal(inject(ActivatedRoute).queryParamMap);

  protected readonly errorSemana = this.sesion.errorSemana;

  // ─── CSA ────────────────────────────────────────────────────────────────

  private readonly directorio = signal<FilaDirectorio[]>([]);
  protected readonly errorDirectorio = signal<ErrorConsola | null>(null);
  protected readonly csas = computed(() => csasConfigurables(this.directorio()));
  protected readonly csa = computed(() => csaElegido(this.csas(), this.parametros()?.get('csa') ?? null));

  // ─── Semanas ────────────────────────────────────────────────────────────

  protected readonly semanas = computed(() => {
    const actual = this.sesion.semanaActual();
    return actual ? semanasDeVistaPrevia(actual) : [];
  });
  /** La próxima semana: desde ahí aplican los cambios. */
  protected readonly desde = computed<string | null>(() => this.semanas()[0] ?? null);
  private readonly semanaPedida = signal<string | null>(null);
  protected readonly semana = computed(() => {
    const pedida = this.semanaPedida();
    return pedida && this.semanas().includes(pedida) ? pedida : (this.semanas()[0] ?? null);
  });

  // ─── Datos del CSA ──────────────────────────────────────────────────────

  /** Plan de cada semana de la vista previa (se piden las 4 juntas para contar filas). */
  private readonly planes = signal<ReadonlyMap<string, FilaPlan[]>>(new Map());
  protected readonly cargandoPlan = signal(false);
  protected readonly errorPlan = signal<ErrorConsola | null>(null);
  private readonly cartera = signal<ProyectoCartera[]>([]);
  protected readonly errorCartera = signal<ErrorConsola | null>(null);
  private readonly historial = signal<ReglaConfig[]>([]);
  protected readonly errorHistorial = signal<ErrorConsola | null>(null);
  private readonly catalogo = signal<ElementoCatalogo[]>([]);

  protected readonly plan = computed(() => this.planes().get(this.semana() ?? '') ?? null);
  protected readonly tarjetas = computed(() => armarTarjetas(this.plan() ?? []));
  protected readonly porEvento = computed(() => {
    const enPlan = new Set((this.plan() ?? []).map(f => f.catalogo_id));
    return elementosPorEvento(this.catalogo()).filter(c => !enPlan.has(c.id));
  });
  protected readonly lineasHistorial = computed(() => {
    const ctx = {
      catalogo: new Map(this.catalogo().map(c => [c.id, c])),
      clientes: new Map(this.cartera().map(p => [p.desarrollador_id, p.cliente_nombre])),
      proyectos: new Map(this.cartera().map(p => [p.proyecto_id, p.proyecto_nombre])),
      personas: new Map(this.directorio().map(u => [u.id, u.nombre])),
    };
    return this.historial().map(r => lineaHistorial(r, ctx));
  });

  // ─── Cambios ────────────────────────────────────────────────────────────

  protected readonly cambio = signal<CambioPendiente | null>(null);
  protected readonly guardandoCambio = signal(false);
  protected readonly errorCambio = signal<ErrorConsola | null>(null);
  protected readonly ajuste = signal<AjustePendiente | null>(null);
  protected readonly aviso = signal<string | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  protected readonly etiquetaCadencia = etiquetaCadencia;
  protected readonly etiquetaUnidad = etiquetaUnidad;
  protected readonly encabezadoCadencia = encabezadoCadencia;
  protected readonly etiquetaOrigen = etiquetaOrigen;
  protected readonly tooltipOrigen = tooltipOrigen;
  protected readonly motivoNoSeGenera = motivoNoSeGenera;
  protected readonly opcionesDeFila = opcionesDeFila;
  protected readonly valorCadencia = valorCadencia;

  private solicitud = 0;
  private csaCargado: string | null = null;

  constructor() {
    void this.cargarDirectorio();
    void this.cargarCatalogo();
    effect(() => {
      const csa = this.csa();
      const semanas = this.semanas();
      untracked(() => {
        this.ajuste.set(null);
        this.cambio.set(null);
        if (csa && semanas.length) void this.cargar(csa, semanas);
      });
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizadorAviso));
  }

  // ─── Carga ──────────────────────────────────────────────────────────────

  protected async cargarDirectorio(): Promise<void> {
    this.errorDirectorio.set(null);
    const r = await this.usuarios.directorio();
    if (r.ok) this.directorio.set(r.datos);
    else this.errorDirectorio.set(r.error);
  }

  private async cargarCatalogo(): Promise<void> {
    const r = await this.repo.catalogo();
    if (r.ok) this.catalogo.set(r.datos);
  }

  private async cargar(csa: CsaConfigurable, semanas: string[]): Promise<void> {
    const n = ++this.solicitud;
    this.cargandoPlan.set(true);
    this.errorPlan.set(null);
    this.errorCartera.set(null);
    this.errorHistorial.set(null);
    // Otro CSA: no se deja a la vista lo del anterior mientras carga.
    if (this.csaCargado !== csa.id) {
      this.planes.set(new Map());
      this.cartera.set([]);
      this.historial.set([]);
      this.csaCargado = csa.id;
    }

    const [planes, cartera, historial] = await Promise.all([
      Promise.all(semanas.map(s => this.repo.plan(csa.id, s))),
      this.repo.cartera(csa.id),
      this.repo.historial(csa.id),
    ]);
    if (n !== this.solicitud) return;
    this.cargandoPlan.set(false);

    const fallido = planes.find(r => !r.ok);
    if (fallido && !fallido.ok) {
      this.errorPlan.set(fallido.error);
      this.planes.set(new Map());
    } else {
      this.planes.set(new Map(semanas.map((s, i) => [s, planes[i].ok ? planes[i].datos : []])));
    }
    if (cartera.ok) this.cartera.set(cartera.datos);
    else this.errorCartera.set(cartera.error);
    if (historial.ok) this.historial.set(historial.datos);
    else this.errorHistorial.set(historial.error);
  }

  protected recargar(): void {
    const csa = this.csa();
    const semanas = this.semanas();
    if (csa && semanas.length) void this.cargar(csa, semanas);
  }

  protected async reintentarSemana(): Promise<void> {
    await this.sesion.cargarSemanaActual();
  }

  // ─── Controles ──────────────────────────────────────────────────────────

  protected elegirCsa(csaNombre: string): void {
    void this.router.navigate([], { queryParams: { csa: csaNombre || null }, queryParamsHandling: 'merge' });
  }

  protected elegirSemana(semana: string): void {
    this.semanaPedida.set(semana);
  }

  protected etiquetaChip(semana: string): string {
    return etiquetaChip(semana, this.planes().get(semana));
  }

  // ─── Cadencia (por cliente y por CSA) ───────────────────────────────────

  protected pedirCambio(tarjeta: Tarjeta, fila: FilaPlan, evento: Event): void {
    const select = evento.target as HTMLSelectElement;
    const actual = valorCadencia(fila);
    if (select.value === actual) return;
    const opciones = opcionesDeFila(fila);
    const donde = fila.cliente_nombre ?? this.csa()?.csaNombre ?? 'CSA';
    this.errorCambio.set(null);
    this.cambio.set({
      tarjeta,
      fila,
      valor: select.value,
      select,
      titulo: `${tarjeta.nombre} · ${donde}`,
      mensaje:
        `${etiquetaOpcion(opciones, actual)} → ${etiquetaOpcion(opciones, select.value)}. ` +
        `Aplica desde ${this.desde() ?? 'la próxima semana'}; la semana en curso no cambia.`,
    });
  }

  protected cancelarCambio(): void {
    const c = this.cambio();
    if (this.guardandoCambio()) return;
    if (c) c.select.value = valorCadencia(c.fila);
    this.cambio.set(null);
    this.errorCambio.set(null);
  }

  protected async confirmarCambio(motivo: string | null): Promise<void> {
    const c = this.cambio();
    const csa = this.csa();
    if (!c || !csa) return;
    this.guardandoCambio.set(true);
    this.errorCambio.set(null);
    const r = await this.repo.guardar({
      usuarioId: csa.id,
      catalogoId: c.fila.catalogo_id,
      desarrolladorId: c.tarjeta.unidad === 'portafolio' ? null : c.fila.desarrollador_id,
      reuniones: reunionesDeCadencia(c.valor),
      motivo,
    });
    this.guardandoCambio.set(false);
    if (!r.ok) {
      this.errorCambio.set(r.error);
      return;
    }
    this.cambio.set(null);
    this.avisar(`Guardado. Aplica desde ${r.datos.desdeSemana || this.desde()}.`);
    this.recargar();
  }

  // ─── Reuniones (por proyecto) ───────────────────────────────────────────

  protected abrirAjuste(tarjeta: Tarjeta, bloque: BloqueCliente): void {
    const desarrolladorId = bloque.desarrolladorId;
    if (!desarrolladorId) return;
    this.ajuste.set({
      elemento: { catalogoId: tarjeta.catalogoId, nombre: tarjeta.nombre, cadenciaCatalogo: tarjeta.cadenciaCatalogo },
      desarrolladorId,
      clienteNombre: bloque.clienteNombre,
      proyectos: this.cartera()
        .filter(p => p.desarrollador_id === desarrolladorId)
        .map(p => ({ id: p.proyecto_id, nombre: p.proyecto_nombre }))
        .sort((a, b) => a.nombre.localeCompare(b.nombre)),
      otros: otrosElementosPorProyecto(this.tarjetas(), tarjeta.catalogoId),
    });
  }

  protected alGuardarAjuste(desde: string): void {
    this.ajuste.set(null);
    this.avisar(`Guardado. Aplica desde ${desde}.`);
    this.recargar();
  }

  private avisar(texto: string): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set(texto);
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
