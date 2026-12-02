import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { SesionConsolaService } from '../../nucleo/sesion-consola.service';
import { ActividadesRepo, SIN_VALOR, type Actividad, type FiltrosActividades } from '../../datos/actividades.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { etiquetaDia, fechaEnMexico } from '../../nucleo/semana';
import { VistaCsaService } from '../../compartido/vista-csa.service';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { SelectorCsaComponent } from '../../compartido/selector-csa/selector-csa.component';
import {
  FormActividadComponent,
  type DatosActividad,
} from '../../compartido/form-actividad/form-actividad.component';
import { ROLES_RESPONSABLE, etiquetaRol } from '../../compartido/form-actividad/actividad.logica';
import { PanelActividadComponent } from './panel-actividad.component';
import {
  ESTATUS_ASIGNABLES,
  FILTROS_POR_OMISION,
  alternarEstado,
  aplicarAtajo,
  atajoActivo,
  clienteProyecto,
  contarTarjetas,
  estaAbierta,
  estadosCerradosPedidos,
  esVencida,
  etiquetaEstados,
  etiquetaEstatus,
  filtrarAbiertas,
  filtrosDesdeParametros,
  opcionesDeFiltro,
  ordenarAbiertas,
  parametrosDesdeFiltros,
  sonPorOmision,
  subtitulo,
  textoVence,
  type Atajo,
  type EstadoFiltro,
  type FiltrosCompromisos,
  type Opcion,
} from './compromisos.logica';

const POR_PAGINA = 25;

/**
 * Compromisos y actividades (mockup CSA 03): una sola lista, tres orígenes.
 * Filtros por estado, rol, persona, proyecto y "solo vencidos", en la URL.
 * El CSA crea actividades manuales y actualiza las suyas; el director elige un
 * CSA y mira en solo lectura. No se borra ni se cancela (decisión 8).
 */
@Component({
  selector: 'app-compromisos',
  imports: [AvisoErrorComponent, SelectorCsaComponent, FormActividadComponent, PanelActividadComponent],
  providers: [VistaCsaService],
  templateUrl: './compromisos.component.html',
  styleUrl: './compromisos.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompromisosComponent {
  private readonly sesion = inject(SesionConsolaService);
  private readonly actividades = inject(ActividadesRepo);
  protected readonly vista = inject(VistaCsaService);

  protected readonly perfil = this.sesion.perfil;
  protected readonly esPrueba = this.sesion.esPrueba;
  protected readonly csa = this.vista.csa;
  protected readonly editable = this.vista.esDueno;
  protected readonly sinCsaNombre = computed(() => this.perfil()?.rol === 'csa' && !this.perfil()?.csa_nombre);

  private readonly hoy = fechaEnMexico(new Date());

  // ─── Filtros (vienen de la URL) ─────────────────────────────────────────

  protected readonly filtros = computed(() => filtrosDesdeParametros(this.vista.parametros() ?? undefined));
  protected readonly estadosFiltro = ESTATUS_ASIGNABLES;
  protected readonly roles = ROLES_RESPONSABLE;
  protected readonly sinValor = SIN_VALOR;
  protected readonly hayFiltros = computed(() => !sonPorOmision(this.filtros()));
  protected readonly atajo = computed(() => atajoActivo(this.filtros()));
  protected readonly etiquetaEstados = computed(() => etiquetaEstados(this.filtros()));

  // ─── Datos ──────────────────────────────────────────────────────────────

  /** Todas las abiertas del CSA; se filtran en pantalla. */
  protected readonly abiertas = signal<Actividad[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);
  protected readonly opciones = signal<{ personas: Opcion[]; proyectos: Opcion[] }>({ personas: [], proyectos: [] });

  /** Cerradas (cumplidas / no cumplidas) que piden los filtros, de 25 en 25. */
  protected readonly cerradas = signal<Actividad[]>([]);
  protected readonly hayMasCerradas = signal(false);
  protected readonly cargandoCerradas = signal(false);
  protected readonly errorCerradas = signal<ErrorConsola | null>(null);

  protected readonly cumplidos = signal<number | null>(null);

  protected readonly abierta = signal<string | null>(null);
  protected readonly formNuevaAbierto = signal(false);
  protected readonly guardandoNueva = signal(false);
  protected readonly errorNueva = signal<ErrorConsola | null>(null);
  protected readonly avisoNueva = signal<string | null>(null);

  protected readonly tarjetas = computed(() => contarTarjetas(this.abiertas(), this.filtros(), this.hoy));
  protected readonly visibles = computed(() => [
    ...filtrarAbiertas(this.abiertas(), this.filtros(), this.hoy),
    ...this.cerradas(),
  ]);
  protected readonly creadoPor = computed(() => {
    const perfil = this.perfil();
    return perfil ? `${perfil.rol}:${perfil.csa_nombre ?? perfil.nombre}` : '';
  });

  /** Lo que cambia la consulta de cerradas: CSA, estados cerrados y filtros. */
  private readonly claveCerradas = computed(() => {
    const f = this.filtros();
    return JSON.stringify([this.csa(), estadosCerradosPedidos(f), f.rol, f.persona, f.proyecto, f.soloVencidos]);
  });
  /** Lo que cambia la tarjeta Cumplidos: CSA, rol, persona y proyecto. */
  private readonly claveCumplidos = computed(() => {
    const f = this.filtros();
    return JSON.stringify([this.csa(), f.rol, f.persona, f.proyecto]);
  });

  private solicitud = 0;
  private solicitudCerradas = 0;
  private solicitudCumplidos = 0;

  constructor() {
    effect(() => {
      const csa = this.csa();
      untracked(() => {
        this.abierta.set(null);
        this.formNuevaAbierto.set(false);
        if (csa) void this.cargar(csa);
        else {
          this.abiertas.set([]);
          this.opciones.set({ personas: [], proyectos: [] });
        }
      });
    });
    effect(() => {
      this.claveCerradas();
      untracked(() => void this.cargarCerradas(true));
    });
    effect(() => {
      this.claveCumplidos();
      untracked(() => void this.contarCumplidos());
    });
  }

  // ─── Carga ──────────────────────────────────────────────────────────────

  private async cargar(csa: string): Promise<void> {
    const n = ++this.solicitud;
    this.cargando.set(true);
    this.error.set(null);
    const [abiertas, opciones] = await Promise.all([
      this.actividades.abiertasDeCsa(csa),
      this.actividades.opcionesDeCsa(csa),
    ]);
    if (n !== this.solicitud) return;
    this.cargando.set(false);
    if (!abiertas.ok) {
      this.abiertas.set([]);
      this.error.set(abiertas.error);
      return;
    }
    this.abiertas.set(ordenarAbiertas(abiertas.datos));
    // Si fallan las opciones, los filtros de persona y proyecto quedan con "Todas"/"Sin…".
    if (opciones.ok) this.opciones.set(opcionesDeFiltro(opciones.datos));
    // `?actividad=<id>` (p. ej. "Ver compromiso" desde Propuestas): la abre.
    const pedida = this.vista.parametros()?.get('actividad');
    if (pedida && abiertas.datos.some(a => a.id === pedida)) this.abierta.set(pedida);
  }

  private filtrosServidor(): FiltrosActividades {
    const f = this.filtros();
    return { rol: f.rol, persona: f.persona, proyecto: f.proyecto, soloVencidos: f.soloVencidos, hoy: this.hoy };
  }

  /** Cerradas que piden los filtros. `desdeCero` reinicia la paginación. */
  protected async cargarCerradas(desdeCero = false): Promise<void> {
    const csa = this.csa();
    const estados = estadosCerradosPedidos(this.filtros());
    const n = ++this.solicitudCerradas;
    if (desdeCero) {
      this.cerradas.set([]);
      this.hayMasCerradas.set(false);
    }
    this.errorCerradas.set(null);
    if (!csa || !estados.length) return;
    this.cargandoCerradas.set(true);
    const r = await this.actividades.cerradasDeCsa(csa, estados, this.filtrosServidor(), this.cerradas().length, POR_PAGINA);
    if (n !== this.solicitudCerradas) return;
    this.cargandoCerradas.set(false);
    if (!r.ok) {
      this.errorCerradas.set(r.error);
      return;
    }
    this.cerradas.update(actuales => [...actuales, ...r.datos]);
    this.hayMasCerradas.set(r.datos.length === POR_PAGINA);
  }

  private async contarCumplidos(): Promise<void> {
    const csa = this.csa();
    const n = ++this.solicitudCumplidos;
    this.cumplidos.set(null);
    if (!csa) return;
    const f = this.filtros();
    const r = await this.actividades.contarCumplidas(csa, { rol: f.rol, persona: f.persona, proyecto: f.proyecto });
    if (n !== this.solicitudCumplidos) return;
    this.cumplidos.set(r.ok ? r.datos : null);
  }

  /** Después de crear o editar: todo se vuelve a leer (lista, opciones, cerradas y tarjetas). */
  protected recargarTodo(): void {
    const csa = this.csa();
    if (!csa) return;
    void this.cargar(csa);
    void this.cargarCerradas(true);
    void this.contarCumplidos();
  }

  // ─── Filtros ────────────────────────────────────────────────────────────

  private cambiarFiltros(nuevos: FiltrosCompromisos): void {
    this.abierta.set(null);
    this.vista.navegar(parametrosDesdeFiltros(nuevos));
  }

  protected marcarEstado(estado: EstadoFiltro, marcado: boolean): void {
    this.cambiarFiltros(alternarEstado(this.filtros(), estado, marcado));
  }

  protected estadoMarcado(estado: EstadoFiltro): boolean {
    return this.filtros().estados.includes(estado);
  }

  protected elegirRol(rol: string): void {
    this.cambiarFiltros({ ...this.filtros(), rol: rol || null });
  }

  protected elegirPersona(persona: string): void {
    this.cambiarFiltros({ ...this.filtros(), persona: persona || null });
  }

  protected elegirProyecto(proyecto: string): void {
    this.cambiarFiltros({ ...this.filtros(), proyecto: proyecto || null });
  }

  protected alternarVencidos(activo: boolean): void {
    this.cambiarFiltros({ ...this.filtros(), soloVencidos: activo });
  }

  protected usarAtajo(atajo: Atajo): void {
    this.cambiarFiltros(aplicarAtajo(this.filtros(), atajo));
  }

  protected limpiarFiltros(): void {
    this.cambiarFiltros({ ...FILTROS_POR_OMISION });
  }

  // ─── Alta ───────────────────────────────────────────────────────────────

  protected abrirNueva(): void {
    this.errorNueva.set(null);
    this.avisoNueva.set(null);
    this.formNuevaAbierto.set(true);
  }

  protected async crear(datos: DatosActividad): Promise<void> {
    const csa = this.csa();
    if (!csa) return;
    this.guardandoNueva.set(true);
    this.errorNueva.set(null);
    const r = await this.actividades.crear(
      {
        titulo: datos.titulo,
        metricaExito: datos.metricaExito,
        responsableRol: datos.responsableRol,
        responsableId: datos.responsableId,
        vence: datos.vence,
        detalle: datos.detalle,
        origen: 'manual',
        instanciaId: null,
        csaNombre: csa,
        proyectoId: datos.proyecto?.proyectoId ?? null,
        proyectoNombre: datos.proyecto?.proyectoNombre ?? null,
        clienteNombre: datos.proyecto?.clienteNombre ?? null,
      },
      this.creadoPor(),
    );
    this.guardandoNueva.set(false);
    if (!r.ok) {
      this.errorNueva.set(r.error);
      return;
    }
    this.formNuevaAbierto.set(false);
    const entra = filtrarAbiertas([r.datos], this.filtros(), this.hoy).length > 0;
    this.avisoNueva.set(entra ? null : `Se creó «${r.datos.titulo}», pero no entra en los filtros actuales.`);
    this.abierta.set(r.datos.id);
    this.recargarTodo();
  }

  // ─── Filas ──────────────────────────────────────────────────────────────

  protected alternarPanel(id: string): void {
    this.abierta.update(actual => (actual === id ? null : id));
  }

  // ─── Textos ─────────────────────────────────────────────────────────────

  protected readonly subtitulo = subtitulo;
  protected readonly clienteProyecto = clienteProyecto;
  protected readonly etiquetaEstatus = etiquetaEstatus;
  protected readonly etiquetaRol = etiquetaRol;
  protected readonly etiquetaDia = etiquetaDia;

  protected textoVence(a: Actividad): string {
    return estaAbierta(a) ? textoVence(a.vence, this.hoy) : '';
  }

  protected vencida(a: Actividad): boolean {
    return esVencida(a, this.hoy);
  }
}
