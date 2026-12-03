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
import { CatalogoRepo, type CambioCatalogo } from '../../datos/catalogo.repo';
import { UsuariosRepo, type FilaDirectorio } from '../../datos/usuarios.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { ConfirmarCambioComponent } from './confirmar-cambio.component';
import { AjustarReunionesComponent, type ElementoAjuste } from './ajustar-reuniones.component';
import { AgregarInstanciaComponent } from './agregar-instancia.component';
import {
  altaDe,
  armarFilasCatalogo,
  armarTarjetas,
  csaElegido,
  csasConfigurables,
  destinosDeQuitar,
  encabezadoCadencia,
  etiquetaCadencia,
  etiquetaChip,
  etiquetaOpcion,
  etiquetaOrigen,
  etiquetaUnidadTabla,
  lineaHistorial,
  motivoNoSeGenera,
  opcionesDeFila,
  otrosElementosPorProyecto,
  retiradas,
  reunionesDeCadencia,
  reunionesParaQuitar,
  semanasDeVistaPrevia,
  tooltipOrigen,
  valorCadencia,
  type BloqueCliente,
  type CsaConfigurable,
  type FilaCatalogo,
  type ProyectoDeCliente,
  type Retirada,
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

type TipoAccion = 'quitar' | 'restaurar' | 'retirar' | 'reactivar';

/** Quitar / restaurar en un CSA, o retirar / reactivar en el catálogo: espera confirmación. */
interface AccionPendiente {
  tipo: TipoAccion;
  catalogoId: string;
  unidad: string;
  titulo: string;
  mensaje: string;
  textoConfirmar: string;
  motivoRequerido: boolean;
  /** Quitar y restaurar: a quién falta guardarle la regla (null = el CSA, en cartera). */
  destinos: (string | null)[];
}

/**
 * Configuración de la rutina (vista del director). Una tabla con el catálogo
 * (instancia, cadencia, unidad y los clientes del CSA elegido); "Editar" abre
 * lo que el sistema genera para ese CSA y deja ajustarlo con
 * consolas_config_guardar. El catálogo se edita con consolas_catalogo_*
 * (agregar, retirar, reactivar) y aplica a todos los CSAs. Todo aplica desde
 * la próxima semana; la semana en curso nunca cambia.
 */
@Component({
  selector: 'app-configuracion',
  imports: [AvisoErrorComponent, ConfirmarCambioComponent, AjustarReunionesComponent, AgregarInstanciaComponent],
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

  // ─── Datos ──────────────────────────────────────────────────────────────

  /** Plan de cada semana de la vista previa (se piden las 4 juntas para contar filas). */
  private readonly planes = signal<ReadonlyMap<string, FilaPlan[]>>(new Map());
  protected readonly errorPlan = signal<ErrorConsola | null>(null);
  private readonly cartera = signal<ProyectoCartera[]>([]);
  protected readonly errorCartera = signal<ErrorConsola | null>(null);
  private readonly historial = signal<ReglaConfig[]>([]);
  protected readonly errorHistorial = signal<ErrorConsola | null>(null);
  /** Todo el catálogo, activas y retiradas. */
  protected readonly catalogo = signal<ElementoCatalogo[]>([]);
  protected readonly errorCatalogo = signal<ErrorConsola | null>(null);
  /** Bitácora del catálogo. Si no se puede leer (p. ej. sin la migración), la tabla sigue. */
  private readonly cambiosCatalogo = signal<CambioCatalogo[]>([]);

  protected readonly plan = computed(() => this.planes().get(this.semana() ?? '') ?? null);
  private readonly tarjetas = computed(() => armarTarjetas(this.plan() ?? []));
  protected readonly filas = computed<FilaCatalogo[]>(() =>
    armarFilasCatalogo(this.catalogo(), this.tarjetas(), this.semana() ?? '', this.csa()?.csaNombre ?? 'este CSA'),
  );
  protected readonly retiradas = computed<Retirada[]>(() =>
    retiradas(this.catalogo(), this.cambiosCatalogo(), this.personas()),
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
  protected readonly aviso = signal<string | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;

  protected readonly etiquetaCadencia = etiquetaCadencia;
  protected readonly etiquetaUnidadTabla = etiquetaUnidadTabla;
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
        this.accion.set(null);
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
    const [catalogo, cambios] = await Promise.all([this.repo.catalogo(), this.catalogoRepo.cambios()]);
    if (catalogo.ok) this.catalogo.set(catalogo.datos);
    else this.errorCatalogo.set(catalogo.error);
    if (cambios.ok) this.cambiosCatalogo.set(cambios.datos);
    else console.warn('[consolas] No se leyó la bitácora del catálogo', cambios.error);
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

  protected alta(catalogoId: string): string | null {
    return altaDe(catalogoId, this.cambiosCatalogo(), this.personas());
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

  // ─── Quitar / restaurar en este CSA; retirar / reactivar en el catálogo ─

  protected pedirQuitar(f: FilaCatalogo, restaurar: boolean): void {
    const csa = this.csa();
    if (!f.tarjeta || !csa) return;
    const destinos = destinosDeQuitar(f.tarjeta);
    const clientes = f.unidad === 'portafolio' ? '' : ` en ${destinos.length === 1 ? 'su cliente' : `sus ${destinos.length} clientes`}`;
    const desde = this.desde() ?? 'la próxima semana';
    this.abrirAccion(
      restaurar
        ? {
            tipo: 'restaurar',
            catalogoId: f.catalogoId,
            unidad: f.unidad,
            titulo: `Restaurar «${f.nombre}» en ${csa.csaNombre}`,
            mensaje: `Vuelve al estándar para ${csa.csaNombre}${clientes} desde ${desde}.`,
            textoConfirmar: 'Restaurar',
            motivoRequerido: false,
            destinos,
          }
        : {
            tipo: 'quitar',
            catalogoId: f.catalogoId,
            unidad: f.unidad,
            titulo: `Quitar «${f.nombre}» de ${csa.csaNombre}`,
            mensaje:
              `Deja de generarse para ${csa.csaNombre}${clientes} desde ${desde}; los demás CSAs la siguen teniendo. ` +
              (f.unidad === 'portafolio' ? '' : 'Un cliente que se le agregue después la tendrá con el estándar. ') +
              'Se puede restaurar.',
            textoConfirmar: 'Quitar',
            motivoRequerido: true,
            destinos,
          },
    );
  }

  protected pedirRetirar(f: FilaCatalogo): void {
    this.abrirAccion({
      tipo: 'retirar',
      catalogoId: f.catalogoId,
      unidad: f.unidad,
      titulo: `Retirar «${f.nombre}» del catálogo`,
      mensaje:
        `Deja de generarse para todos los CSAs desde ${this.desde() ?? 'la próxima semana'}. ` +
        'Las filas ya generadas se quedan como histórico. Se puede reactivar.',
      textoConfirmar: 'Retirar',
      motivoRequerido: true,
      destinos: [],
    });
  }

  protected pedirReactivar(r: Retirada): void {
    this.abrirAccion({
      tipo: 'reactivar',
      catalogoId: r.catalogoId,
      unidad: r.unidad,
      titulo: `Reactivar «${r.nombre}»`,
      mensaje:
        `Vuelve a generarse para todos los CSAs desde ${this.desde() ?? 'la próxima semana'}, ` +
        'con las reglas que cada CSA tenga para ella.',
      textoConfirmar: 'Reactivar',
      motivoRequerido: false,
      destinos: [],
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
    this.guardandoAccion.set(true);
    this.errorAccion.set(null);
    switch (a.tipo) {
      case 'quitar':
      case 'restaurar':
        await this.guardarEnCsa(a, motivo);
        break;
      case 'retirar':
      case 'reactivar': {
        const r =
          a.tipo === 'retirar'
            ? await this.catalogoRepo.retirar(a.catalogoId, motivo ?? '')
            : await this.catalogoRepo.reactivar(a.catalogoId, motivo);
        this.guardandoAccion.set(false);
        if (!r.ok) {
          this.errorAccion.set(r.error);
          return;
        }
        this.accion.set(null);
        const desde = r.datos.desdeSemana || this.desde();
        this.avisar(
          a.tipo === 'retirar'
            ? `Retirada del catálogo. Deja de generarse desde ${desde}.`
            : `Reactivada. Se genera desde ${desde}.`,
        );
        await this.cargarCatalogo();
        this.recargar();
        return;
      }
    }
  }

  /**
   * Quitar o restaurar en un CSA: una regla por cliente (o una para el CSA). Si
   * alguna falla, el diálogo se queda abierto con las que faltan; reintentar no
   * vuelve a mandar las que ya se guardaron.
   */
  private async guardarEnCsa(a: AccionPendiente, motivo: string | null): Promise<void> {
    const csa = this.csa();
    if (!csa) return;
    const reuniones = a.tipo === 'quitar' ? reunionesParaQuitar(a.unidad) : [];
    const faltan: (string | null)[] = [];
    let error: ErrorConsola | null = null;
    let desde = '';
    for (const d of a.destinos) {
      const r = await this.repo.guardar({ usuarioId: csa.id, catalogoId: a.catalogoId, desarrolladorId: d, reuniones, motivo });
      if (r.ok) desde ||= r.datos.desdeSemana;
      else {
        faltan.push(d);
        error ??= r.error;
      }
    }
    this.guardandoAccion.set(false);
    if (error) {
      const guardados = a.destinos.length - faltan.length;
      this.accion.set({ ...a, destinos: faltan });
      this.errorAccion.set(
        guardados ? { ...error, mensaje: `${error.mensaje} (Se guardaron ${guardados}; faltan ${faltan.length}.)` } : error,
      );
      if (guardados) this.recargar();
      return;
    }
    this.accion.set(null);
    this.avisar(`Guardado. Aplica desde ${desde || this.desde()}.`);
    this.recargar();
  }

  // ─── Agregar al catálogo ────────────────────────────────────────────────

  protected async alAgregar(desde: string): Promise<void> {
    this.agregando.set(false);
    this.avisar(`Agregada al catálogo. Se genera desde ${desde}.`);
    await this.cargarCatalogo();
    this.recargar();
  }

  private avisar(texto: string): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set(texto);
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), 5000);
  }
}
