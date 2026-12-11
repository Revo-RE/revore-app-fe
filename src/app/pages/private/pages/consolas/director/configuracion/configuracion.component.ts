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
import { CatalogoRepo, type AsignacionCsa, type CambioCatalogo } from '../../datos/catalogo.repo';
import { UsuariosRepo, type FilaDirectorio } from '../../datos/usuarios.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { ConfirmarCambioComponent } from './confirmar-cambio.component';
import { AjustarReunionesComponent, type ElementoAjuste } from './ajustar-reuniones.component';
import { AgregarInstanciaComponent, type InstanciaAgregada } from './agregar-instancia.component';
import { CambiarCsaComponent } from './cambiar-csa.component';
import {
  armarFilasCatalogo,
  asignadosPorInstancia,
  armarTarjetas,
  bannerQuitada,
  cadenciaDelCatalogo,
  csaElegido,
  csasConfigurables,
  etiquetaCadencia,
  etiquetaChip,
  etiquetaOpcion,
  etiquetaOrigen,
  filasDelCatalogo,
  lineaCambioCatalogo,
  lineaHistorial,
  motivoNoSeGenera,
  opcionesDeFila,
  otrosElementosPorProyecto,
  retiradasDelCatalogo,
  reunionesDeCadencia,
  semanasDeVistaPrevia,
  textoEliminada,
  textoReactivar,
  textoRetirada,
  tooltipOrigen,
  valorCadencia,
  type BloqueCliente,
  type CsaConfigurable,
  type FilaCatalogo,
  type FilaDelCatalogo,
  type ProyectoDeCliente,
  type RetiradaDelCatalogo,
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

/** Retirar / reactivar / eliminar en el catálogo, o quitar / devolver a un CSA: espera confirmación. */
interface AccionPendiente {
  tipo: 'retirar' | 'reactivar' | 'eliminar' | 'quitar' | 'devolver';
  catalogoId: string;
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  motivoRequerido: boolean;
}

const TOOLTIP_QUITADA =
  'Sus reglas por cliente se quedan guardadas y vuelven a aplicar cuando se le vuelva a agregar.';

/**
 * Configuración de la rutina (vista del director), en dos partes:
 *   - Arriba, el catálogo de la rutina: agregar (para todos los CSA o solo para
 *     algunos), cambiar para qué CSA es, retirar, reactivar y eliminar las
 *     retiradas (consolas_catalogo_*), con su historial.
 *   - Abajo, la rutina de un CSA: una fila por instancia con sus clientes;
 *     "Editar" abre lo que el sistema le genera y deja ajustarlo
 *     (consolas_config_guardar), quitársela o devolvérsela
 *     (consolas_config_quitar_de_csa / consolas_config_devolver_a_csa).
 * Todo aplica desde la próxima semana; la semana en curso y el histórico no cambian.
 */
@Component({
  selector: 'app-configuracion',
  imports: [
    AvisoErrorComponent,
    ConfirmarCambioComponent,
    AjustarReunionesComponent,
    AgregarInstanciaComponent,
    CambiarCsaComponent,
  ],
  templateUrl: './configuracion.component.html',
  styleUrl: './configuracion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfiguracionComponent {
  private readonly sesion = inject(SesionConsolaService);
  private readonly repo = inject(ConfiguracionRepo);
  private readonly catalogoRepo = inject(CatalogoRepo);
  private readonly usuarios = inject(UsuariosRepo);
  private readonly router = inject(Router);
  private readonly parametros = toSignal(inject(ActivatedRoute).queryParamMap);

  protected readonly errorSemana = this.sesion.errorSemana;
  protected readonly tooltipQuitada = TOOLTIP_QUITADA;

  // ─── CSA ────────────────────────────────────────────────────────────────

  private readonly directorio = signal<FilaDirectorio[]>([]);
  protected readonly errorDirectorio = signal<ErrorConsola | null>(null);
  protected readonly csas = computed(() => csasConfigurables(this.directorio()));
  protected readonly csa = computed(() => csaElegido(this.csas(), this.parametros()?.get('csa') ?? null));
  private readonly personas = computed(() => new Map(this.directorio().map(u => [u.id, u.nombre])));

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

  // ─── Catálogo (todos los CSA) ───────────────────────────────────────────

  /** El catálogo de los CSA, activas y retiradas. */
  protected readonly catalogo = signal<ElementoCatalogo[]>([]);
  protected readonly cargoCatalogo = signal(false);
  protected readonly errorCatalogo = signal<ErrorConsola | null>(null);
  private readonly cambiosCatalogo = signal<CambioCatalogo[]>([]);
  protected readonly errorCambiosCatalogo = signal<ErrorConsola | null>(null);
  /** CSA asignados de las instancias que no son para todos. */
  private readonly asignaciones = signal<AsignacionCsa[]>([]);
  protected readonly errorAsignaciones = signal<ErrorConsola | null>(null);
  private readonly asignados = computed(() => asignadosPorInstancia(this.asignaciones(), this.directorio()));

  protected readonly filasCatalogo = computed<FilaDelCatalogo[]>(() =>
    filasDelCatalogo(this.catalogo(), this.sesion.semanaActual(), this.asignados()),
  );
  protected readonly retiradas = computed<RetiradaDelCatalogo[]>(() =>
    retiradasDelCatalogo(this.catalogo(), this.cambiosCatalogo(), this.personas(), this.asignados()),
  );
  protected readonly historialCatalogo = computed(() => {
    const nombres = new Map(this.catalogo().map(c => [c.id, c.nombre]));
    return this.cambiosCatalogo().map(c => lineaCambioCatalogo(c, nombres, this.personas()));
  });
  private readonly activos = computed(() => new Set(this.catalogo().filter(c => c.activo).map(c => c.id)));

  // ─── Rutina del CSA elegido ─────────────────────────────────────────────

  /** Plan de cada semana de la vista previa (se piden las 4 juntas para contar filas). */
  private readonly planes = signal<ReadonlyMap<string, FilaPlan[]>>(new Map());
  protected readonly errorPlan = signal<ErrorConsola | null>(null);
  private readonly cartera = signal<ProyectoCartera[]>([]);
  protected readonly errorCartera = signal<ErrorConsola | null>(null);
  private readonly historial = signal<ReglaConfig[]>([]);
  protected readonly errorHistorial = signal<ErrorConsola | null>(null);

  protected readonly plan = computed(() => this.planes().get(this.semana() ?? '') ?? null);
  private readonly tarjetas = computed(() => armarTarjetas(this.plan() ?? []));
  protected readonly filas = computed<FilaCatalogo[]>(() =>
    armarFilasCatalogo(this.catalogo(), this.tarjetas(), this.semana() ?? '', this.csa()?.csaNombre ?? 'este CSA', {
      csaId: this.csa()?.id ?? null,
      asignados: this.asignados(),
    }),
  );
  protected readonly lineasHistorial = computed(() => {
    const ctx = {
      catalogo: new Map(this.catalogo().map(c => [c.id, c])),
      clientes: new Map(this.cartera().map(p => [p.desarrollador_id, p.cliente_nombre])),
      proyectos: new Map(this.cartera().map(p => [p.proyecto_id, p.proyecto_nombre])),
      personas: this.personas(),
    };
    return this.historial().map(r => lineaHistorial(r, ctx));
  });

  /** Filas abiertas con "Editar". */
  protected readonly abiertas = signal<ReadonlySet<string>>(new Set());

  // ─── Cambios ────────────────────────────────────────────────────────────

  protected readonly cambio = signal<CambioPendiente | null>(null);
  protected readonly guardandoCambio = signal(false);
  protected readonly errorCambio = signal<ErrorConsola | null>(null);
  protected readonly ajuste = signal<AjustePendiente | null>(null);
  protected readonly accion = signal<AccionPendiente | null>(null);
  protected readonly guardandoAccion = signal(false);
  protected readonly errorAccion = signal<ErrorConsola | null>(null);
  protected readonly agregando = signal(false);
  /** La instancia a la que se le cambia para qué CSA es. */
  protected readonly cambiandoCsa = signal<FilaDelCatalogo | null>(null);
  protected readonly aviso = signal<string | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  protected readonly cadenciaDelCatalogo = cadenciaDelCatalogo;
  protected readonly etiquetaCadencia = etiquetaCadencia;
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
        if (this.accion()?.tipo === 'quitar' || this.accion()?.tipo === 'devolver') this.accion.set(null);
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

  protected async cargarCatalogo(): Promise<void> {
    this.errorCatalogo.set(null);
    this.errorCambiosCatalogo.set(null);
    this.errorAsignaciones.set(null);
    const [catalogo, cambios, asignaciones] = await Promise.all([
      this.repo.catalogo(),
      this.catalogoRepo.cambios(),
      this.catalogoRepo.asignaciones(),
    ]);
    if (catalogo.ok) this.catalogo.set(catalogo.datos);
    else this.errorCatalogo.set(catalogo.error);
    if (cambios.ok) this.cambiosCatalogo.set(cambios.datos);
    else this.errorCambiosCatalogo.set(cambios.error);
    if (asignaciones.ok) this.asignaciones.set(asignaciones.datos);
    else this.errorAsignaciones.set(asignaciones.error);
    this.cargoCatalogo.set(true);
  }

  private async cargar(csa: CsaConfigurable, semanas: string[]): Promise<void> {
    const n = ++this.solicitud;
    this.errorPlan.set(null);
    this.errorCartera.set(null);
    this.errorHistorial.set(null);
    // Otro CSA: no se deja a la vista lo del anterior mientras carga.
    if (this.csaCargado !== csa.id) {
      this.planes.set(new Map());
      this.cartera.set([]);
      this.historial.set([]);
      this.abiertas.set(new Set());
      this.csaCargado = csa.id;
    }

    const [planes, cartera, historial] = await Promise.all([
      Promise.all(semanas.map(s => this.repo.plan(csa.id, s))),
      this.repo.cartera(csa.id),
      this.repo.historial(csa.id),
    ]);
    if (n !== this.solicitud) return;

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

  protected alternar(catalogoId: string): void {
    this.abiertas.update(actual =>
      actual.has(catalogoId) ? new Set([...actual].filter(id => id !== catalogoId)) : new Set([...actual, catalogoId]),
    );
  }

  protected banner(f: FilaCatalogo): string | null {
    return f.tarjeta ? bannerQuitada(f.tarjeta, this.csa()?.csaNombre ?? 'este CSA') : null;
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
      otros: otrosElementosPorProyecto(this.tarjetas(), tarjeta.catalogoId, this.activos()),
    });
  }

  protected alGuardarAjuste(desde: string): void {
    this.ajuste.set(null);
    this.avisar(`Guardado. Aplica desde ${desde}.`);
    this.recargar();
  }

  // ─── Catálogo: retirar, reactivar y eliminar; CSA: quitar y volver a agregar

  protected pedirRetirar(f: FilaDelCatalogo): void {
    this.abrirAccion({
      tipo: 'retirar',
      catalogoId: f.id,
      titulo: `Retirar «${f.nombre}»`,
      mensaje:
        `Deja de generarse para ${f.paraFrase} desde ${this.desde() ?? 'la próxima semana'}. ` +
        'Las filas de esta semana y el histórico se quedan.',
      textoConfirmar: 'Retirar',
      motivoRequerido: true,
    });
  }

  protected pedirReactivar(r: RetiradaDelCatalogo): void {
    this.abrirAccion({
      tipo: 'reactivar',
      catalogoId: r.id,
      titulo: `Reactivar «${r.nombre}»`,
      mensaje: textoReactivar(r, this.desde() ?? 'la próxima semana'),
      textoConfirmar: 'Reactivar',
      motivoRequerido: true,
    });
  }

  /** Solo las retiradas: sale de la Configuración y ya no se puede reactivar. */
  protected pedirEliminar(r: RetiradaDelCatalogo): void {
    this.abrirAccion({
      tipo: 'eliminar',
      catalogoId: r.id,
      titulo: `Eliminar «${r.nombre}»`,
      mensaje:
        'Desaparece de la Configuración y no se puede reactivar. Su historial (las filas de rutina de semanas ' +
        'pasadas) se queda.',
      textoConfirmar: 'Eliminar',
      motivoRequerido: true,
    });
  }

  protected pedirQuitar(f: FilaCatalogo): void {
    const csa = this.csa();
    if (!csa) return;
    this.abrirAccion({
      tipo: 'quitar',
      catalogoId: f.catalogoId,
      titulo: `Quitar «${f.nombre}» de ${csa.csaNombre}`,
      mensaje:
        `Desde ${this.desde() ?? 'la próxima semana'} no se le genera a ${csa.csaNombre}. ` +
        'Sus reglas por cliente se quedan guardadas para cuando se le vuelva a agregar.',
      textoConfirmar: 'Quitar',
      motivoRequerido: true,
    });
  }

  protected pedirDevolver(f: FilaCatalogo): void {
    const csa = this.csa();
    if (!csa) return;
    this.abrirAccion({
      tipo: 'devolver',
      catalogoId: f.catalogoId,
      titulo: `Volver a agregar «${f.nombre}» a ${csa.csaNombre}`,
      mensaje: `Se le vuelve a generar desde ${this.desde() ?? 'la próxima semana'}, con sus reglas por cliente.`,
      textoConfirmar: 'Volver a agregar',
      motivoRequerido: false,
    });
  }

  private abrirAccion(a: AccionPendiente): void {
    this.errorAccion.set(null);
    this.accion.set(a);
  }

  protected cancelarAccion(): void {
    if (this.guardandoAccion()) return;
    this.accion.set(null);
    this.errorAccion.set(null);
  }

  protected async confirmarAccion(motivo: string | null): Promise<void> {
    const a = this.accion();
    if (!a) return;
    const csa = this.csa();
    this.guardandoAccion.set(true);
    this.errorAccion.set(null);
    let error: ErrorConsola | null = null;
    switch (a.tipo) {
      case 'retirar': {
        const r = await this.catalogoRepo.retirar(a.catalogoId, motivo ?? '');
        if (r.ok) this.avisar(textoRetirada(r.datos.desdeSemana || this.desde(), r.datos.pendientesEstaSemana), 12000);
        else error = r.error;
        break;
      }
      case 'reactivar': {
        const r = await this.catalogoRepo.reactivar(a.catalogoId, motivo ?? '');
        if (r.ok) this.avisar(`Reactivada. Vuelve desde ${r.datos || this.desde()}.`);
        else error = r.error;
        break;
      }
      case 'eliminar': {
        const r = await this.catalogoRepo.eliminar(a.catalogoId, motivo ?? '');
        if (r.ok) this.avisar(textoEliminada(r.datos), 12000);
        else error = r.error;
        break;
      }
      case 'quitar':
      case 'devolver': {
        if (!csa) break;
        const r =
          a.tipo === 'quitar'
            ? await this.repo.quitarDeCsa(csa.id, a.catalogoId, motivo ?? '')
            : await this.repo.devolverACsa(csa.id, a.catalogoId, motivo);
        if (r.ok) {
          const desde = r.datos || this.desde();
          this.avisar(
            a.tipo === 'quitar'
              ? `Quitada a ${csa.csaNombre} desde ${desde}.`
              : `Vuelve a generarse para ${csa.csaNombre} desde ${desde}.`,
          );
        } else error = r.error;
        break;
      }
    }
    this.guardandoAccion.set(false);
    if (error) {
      this.errorAccion.set(error);
      return;
    }
    this.accion.set(null);
    if (a.tipo === 'retirar' || a.tipo === 'reactivar' || a.tipo === 'eliminar') await this.cargarCatalogo();
    this.recargar();
  }

  // ─── Agregar al catálogo y cambiar para qué CSA es ──────────────────────

  protected async alAgregar(a: InstanciaAgregada): Promise<void> {
    this.agregando.set(false);
    this.avisar(`Agregada al catálogo. Se genera para ${a.para} desde ${a.desde}.`);
    await this.cargarCatalogo();
    this.recargar();
  }

  protected async alCambiarCsa(aviso: string): Promise<void> {
    this.cambiandoCsa.set(null);
    this.avisar(aviso, 8000);
    await this.cargarCatalogo();
    this.recargar();
  }

  private avisar(texto: string, ms = 5000): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set(texto);
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), ms);
  }
}
