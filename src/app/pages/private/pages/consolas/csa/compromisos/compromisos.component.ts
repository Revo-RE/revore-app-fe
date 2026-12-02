import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { SesionConsolaService } from '../../nucleo/sesion-consola.service';
import { ActividadesRepo, type Actividad } from '../../datos/actividades.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { etiquetaDia, fechaEnMexico } from '../../nucleo/semana';
import { VistaCsaService } from '../../compartido/vista-csa.service';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { SelectorCsaComponent } from '../../compartido/selector-csa/selector-csa.component';
import {
  FormActividadComponent,
  type DatosActividad,
} from '../../compartido/form-actividad/form-actividad.component';
import { etiquetaRol } from '../../compartido/form-actividad/actividad.logica';
import { PanelActividadComponent } from './panel-actividad.component';
import {
  DIAS_POR_VENCER,
  FILTROS,
  estaAbierta,
  esVencida,
  etiquetaEstatus,
  filtrar,
  ordenarAbiertas,
  resumirCompromisos,
  subtitulo,
  textoVence,
  type FiltroCompromisos,
} from './compromisos.logica';

const POR_PAGINA = 25;

/**
 * Compromisos y actividades (mockup CSA 03): una sola lista, tres orígenes.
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

  protected readonly filtros = FILTROS;
  protected readonly diasPorVencer = DIAS_POR_VENCER;
  private readonly hoy = fechaEnMexico(new Date());

  protected readonly filtro = signal<FiltroCompromisos>('todos');
  protected readonly abiertas = signal<Actividad[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);

  protected readonly cerradas = signal<Actividad[]>([]);
  private cerradasCargadas = false;
  protected readonly hayMasCerradas = signal(false);
  protected readonly cargandoCerradas = signal(false);
  protected readonly errorCerradas = signal<ErrorConsola | null>(null);

  protected readonly abierta = signal<string | null>(null);
  protected readonly formNuevaAbierto = signal(false);
  protected readonly guardandoNueva = signal(false);
  protected readonly errorNueva = signal<ErrorConsola | null>(null);

  protected readonly resumen = computed(() => resumirCompromisos(this.abiertas(), this.hoy));
  protected readonly visibles = computed(() =>
    this.filtro() === 'cerrados' ? this.cerradas() : filtrar(this.abiertas(), this.filtro(), this.hoy),
  );
  protected readonly creadoPor = computed(() => {
    const perfil = this.perfil();
    return perfil ? `${perfil.rol}:${perfil.csa_nombre ?? perfil.nombre}` : '';
  });

  private solicitud = 0;

  constructor() {
    effect(() => {
      const csa = this.csa();
      untracked(() => {
        this.abierta.set(null);
        this.formNuevaAbierto.set(false);
        this.cerradas.set([]);
        this.cerradasCargadas = false;
        this.hayMasCerradas.set(false);
        if (csa) {
          void this.cargar(csa);
          if (this.filtro() === 'cerrados') void this.cargarCerradas();
        } else {
          this.abiertas.set([]);
        }
      });
    });
  }

  // ─── Carga ──────────────────────────────────────────────────────────────

  private async cargar(csa: string): Promise<void> {
    const n = ++this.solicitud;
    this.cargando.set(true);
    this.error.set(null);
    const r = await this.actividades.abiertasDeCsa(csa);
    if (n !== this.solicitud) return;
    this.cargando.set(false);
    if (!r.ok) {
      this.abiertas.set([]);
      this.error.set(r.error);
      return;
    }
    this.abiertas.set(ordenarAbiertas(r.datos));
    // `?actividad=<id>` (p. ej. "Ver compromiso" desde Propuestas): la abre.
    const pedida = this.vista.parametros()?.get('actividad');
    if (pedida && r.datos.some(a => a.id === pedida)) {
      this.filtro.set('todos');
      this.abierta.set(pedida);
    }
  }

  protected recargar(): void {
    const csa = this.csa();
    if (csa) void this.cargar(csa);
  }

  protected async cargarCerradas(): Promise<void> {
    const csa = this.csa();
    if (!csa) return;
    this.cargandoCerradas.set(true);
    this.errorCerradas.set(null);
    const desde = this.cerradas().length;
    const r = await this.actividades.cerradasDeCsa(csa, desde, POR_PAGINA);
    this.cargandoCerradas.set(false);
    if (!r.ok) {
      this.errorCerradas.set(r.error);
      return;
    }
    this.cerradasCargadas = true;
    this.cerradas.update(actuales => [...actuales, ...r.datos]);
    this.hayMasCerradas.set(r.datos.length === POR_PAGINA);
  }

  protected elegirFiltro(filtro: FiltroCompromisos): void {
    this.filtro.set(filtro);
    this.abierta.set(null);
    if (filtro === 'cerrados' && !this.cerradasCargadas) void this.cargarCerradas();
  }

  // ─── Alta ───────────────────────────────────────────────────────────────

  protected abrirNueva(): void {
    this.errorNueva.set(null);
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
    this.reemplazar(r.datos);
    if (this.filtro() === 'cerrados') this.filtro.set('todos');
    this.abierta.set(r.datos.id);
  }

  // ─── Filas ──────────────────────────────────────────────────────────────

  /** Pone la fila que regresó la base en la lista que le toca (abiertas o cerradas). */
  protected reemplazar(actividad: Actividad): void {
    this.abiertas.update(lista => {
      const sin = lista.filter(a => a.id !== actividad.id);
      return estaAbierta(actividad) ? ordenarAbiertas([...sin, actividad]) : sin;
    });
    if (this.cerradasCargadas) {
      this.cerradas.update(lista => {
        const sin = lista.filter(a => a.id !== actividad.id);
        return estaAbierta(actividad) ? sin : [actividad, ...sin];
      });
    }
  }

  protected alternarPanel(id: string): void {
    this.abierta.update(actual => (actual === id ? null : id));
  }

  // ─── Textos ─────────────────────────────────────────────────────────────

  protected readonly subtitulo = subtitulo;
  protected readonly etiquetaEstatus = etiquetaEstatus;
  protected readonly etiquetaRol = etiquetaRol;
  protected readonly etiquetaDia = etiquetaDia;

  protected textoVence(a: Actividad): string {
    return estaAbierta(a) ? textoVence(a.vence, this.hoy) : '';
  }

  protected vencida(a: Actividad): boolean {
    return esVencida(a, this.hoy);
  }

  protected readonly textoVacio = computed(() => {
    if (this.filtro() === 'cerrados') return 'Todavía no hay compromisos cerrados.';
    if (!this.abiertas().length) return 'No hay compromisos abiertos.';
    return 'Ningún compromiso abierto cumple este filtro.';
  });
}
