import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SesionConsolaService } from '../../nucleo/sesion-consola.service';
import { PropuestasRepo, type Corrida, type Propuesta } from '../../datos/propuestas.repo';
import { RutinaRepo, type CatalogoRutina, type InstanciaRutina } from '../../datos/rutina.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { CSA_PRUEBA } from '../../nucleo/tipos';
import { exito } from '../../nucleo/resultado';
import { etiquetaFechaHora } from '../../nucleo/semana';
import { GUIA_REVISION_CLAUDE } from '../../nucleo/enlaces';
import { VistaCsaService } from '../../compartido/vista-csa.service';
import { PropuestasPendientesService } from '../../compartido/propuestas-pendientes.service';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { SelectorCsaComponent } from '../../compartido/selector-csa/selector-csa.component';
import { armarFilas } from '../rutina/rutina.logica';
import { NotaPropuestasComponent } from './nota-propuestas.component';
import {
  agruparPorNota,
  carteraDe,
  etiquetaInstancia,
  filtroDePropuestas,
  idsPorNombrar,
  instanciasParaEvidencia,
  type OpcionInstancia,
} from './propuestas.logica';

const POR_PAGINA = 25;
const DIAS_RESUELTAS = 30;

/**
 * Propuestas de Claude: lo que Claude propone a partir de las notas de Gemini.
 * El CSA corrige, acepta o descarta; nada se vuelve compromiso ni evidencia
 * hasta que lo acepta. El director mira en solo lectura y ve las revisiones.
 */
@Component({
  selector: 'app-propuestas',
  imports: [AvisoErrorComponent, SelectorCsaComponent, NotaPropuestasComponent, RouterLink],
  providers: [VistaCsaService],
  templateUrl: './propuestas.component.html',
  styleUrl: './propuestas.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PropuestasComponent {
  private readonly sesion = inject(SesionConsolaService);
  private readonly repo = inject(PropuestasRepo);
  private readonly rutina = inject(RutinaRepo);
  private readonly contador = inject(PropuestasPendientesService);
  protected readonly vista = inject(VistaCsaService);

  protected readonly perfil = this.sesion.perfil;
  protected readonly esDirector = this.sesion.esDirector;
  protected readonly esPrueba = this.sesion.esPrueba;
  protected readonly csa = this.vista.csa;
  protected readonly editable = this.vista.esDueno;
  protected readonly sinCsaNombre = computed(() => this.perfil()?.rol === 'csa' && !this.perfil()?.csa_nombre);

  // ─── Datos ──────────────────────────────────────────────────────────────

  protected readonly pendientes = signal<Propuesta[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);
  protected readonly corrida = signal<Corrida | null>(null);
  protected readonly corridaCargada = signal(false);

  private readonly instanciasSemana = signal<InstanciaRutina[]>([]);
  private readonly instanciasOtras = signal<InstanciaRutina[]>([]);
  private readonly catalogo = signal<CatalogoRutina[]>([]);

  protected readonly resueltasAbiertas = signal(false);
  protected readonly resueltas = signal<Propuesta[]>([]);
  protected readonly hayMasResueltas = signal(false);
  protected readonly cargandoResueltas = signal(false);
  protected readonly errorResueltas = signal<ErrorConsola | null>(null);

  private readonly corridasTodas = signal<Corrida[]>([]);
  protected readonly errorCorridas = signal<ErrorConsola | null>(null);

  // ─── Derivados ──────────────────────────────────────────────────────────

  protected readonly grupos = computed(() => agruparPorNota(this.pendientes()));
  /** Nombres (lista madre) de los proyectos que cubren las reuniones agrupadas. */
  private readonly nombresProyectos = signal<ReadonlyMap<string, string>>(new Map());
  protected readonly cartera = computed(() => carteraDe(this.instanciasSemana(), this.nombresProyectos()));

  private readonly etiquetas = computed(() => {
    const semanaActual = this.sesion.semanaActual();
    const mapa = new Map<string, string>();
    for (const i of [...this.instanciasSemana(), ...this.instanciasOtras()]) {
      mapa.set(i.id, etiquetaInstancia(i, this.catalogo(), semanaActual));
    }
    return mapa;
  });

  /** id → nombre legible; null es un compromiso suelto. */
  protected readonly etiquetaInstancia = computed(() => {
    const mapa = this.etiquetas();
    return (id: string | null) => (id ? (mapa.get(id) ?? 'Instancia de otra semana') : 'Compromiso suelto (sin rutina)');
  });

  /** Instancias de la semana en curso, en el orden de la rutina. */
  protected readonly instanciasLigables = computed<OpcionInstancia[]>(() => {
    const nombre = this.etiquetaInstancia();
    return armarFilas(this.instanciasSemana(), this.catalogo(), []).map(f => ({
      id: f.instancia.id,
      etiqueta: nombre(f.instancia.id),
    }));
  });

  protected readonly opcionesEvidencia = computed<OpcionInstancia[]>(() => {
    const libres = new Set(instanciasParaEvidencia(this.instanciasSemana()).map(i => i.id));
    return this.instanciasLigables().filter(o => libres.has(o.id));
  });

  protected readonly corridasVisibles = computed(() =>
    this.vista.pruebaVisible() ? this.corridasTodas() : this.corridasTodas().filter(c => c.csa_nombre !== CSA_PRUEBA),
  );

  protected readonly etiquetaFechaHora = etiquetaFechaHora;
  /** Guía para programar la revisión (nucleo/enlaces.ts). */
  protected readonly guia = GUIA_REVISION_CLAUDE;

  private solicitud = 0;

  constructor() {
    effect(() => {
      const csa = this.csa();
      const semanaActual = this.sesion.semanaActual();
      untracked(() => {
        this.resueltasAbiertas.set(false);
        this.resueltas.set([]);
        if (csa) void this.cargar(csa, semanaActual);
        else this.pendientes.set([]);
      });
    });
    if (this.esDirector()) void this.cargarCorridas();
  }

  // ─── Carga ──────────────────────────────────────────────────────────────

  private async cargar(csa: string, semanaActual: string | null): Promise<void> {
    const n = ++this.solicitud;
    const filtro = filtroDePropuestas(this.perfil(), csa);
    if (!filtro) {
      this.pendientes.set([]);
      return;
    }
    this.cargando.set(true);
    this.error.set(null);

    const [pendientes, corrida, instancias, catalogo] = await Promise.all([
      this.repo.pendientes(filtro),
      this.repo.ultimaCorrida(filtro),
      semanaActual ? this.rutina.instanciasDeSemana(semanaActual, csa) : Promise.resolve(exito<InstanciaRutina[]>([])),
      this.catalogo().length ? Promise.resolve(exito(this.catalogo())) : this.rutina.catalogo(),
    ]);
    if (n !== this.solicitud) return;
    if (!pendientes.ok || !corrida.ok || !instancias.ok || !catalogo.ok) {
      const primero = [pendientes, corrida, instancias, catalogo].find(r => !r.ok);
      this.error.set(primero && !primero.ok ? primero.error : null);
      this.cargando.set(false);
      return;
    }

    // Instancias que las propuestas referencian y no son de esta semana: solo para el nombre.
    const deEstaSemana = new Set(instancias.datos.map(i => i.id));
    const otras = [...new Set(pendientes.datos.map(p => p.instancia_id).filter((id): id is string => !!id && !deEstaSemana.has(id)))];
    const [otrasR, nombres] = await Promise.all([
      this.rutina.instanciasPorIds(otras),
      this.rutina.nombresDeProyectos(idsPorNombrar(instancias.datos)),
    ]);
    if (n !== this.solicitud) return;

    this.catalogo.set(catalogo.datos);
    this.instanciasSemana.set(instancias.datos);
    this.nombresProyectos.set(nombres);
    this.instanciasOtras.set(otrasR.ok ? otrasR.datos : []);
    this.pendientes.set(pendientes.datos);
    this.corrida.set(corrida.datos);
    this.corridaCargada.set(true);
    this.cargando.set(false);
  }

  /** Después de editar, aceptar o descartar: recarga, y el contador de la pestaña. */
  protected async recargar(): Promise<void> {
    const csa = this.csa();
    if (!csa) return;
    void this.contador.refrescar();
    await this.cargar(csa, this.sesion.semanaActual());
    if (this.resueltasAbiertas()) {
      this.resueltas.set([]);
      await this.cargarResueltas();
    }
  }

  protected async cargarCorridas(): Promise<void> {
    this.errorCorridas.set(null);
    const r = await this.repo.ultimasCorridas();
    if (r.ok) this.corridasTodas.set(r.datos);
    else this.errorCorridas.set(r.error);
  }

  // ─── Resueltas ──────────────────────────────────────────────────────────

  protected alternarResueltas(): void {
    const abrir = !this.resueltasAbiertas();
    this.resueltasAbiertas.set(abrir);
    if (abrir && !this.resueltas().length) void this.cargarResueltas();
  }

  protected async cargarResueltas(): Promise<void> {
    const filtro = filtroDePropuestas(this.perfil(), this.csa());
    if (!filtro) return;
    this.cargandoResueltas.set(true);
    this.errorResueltas.set(null);
    const desdeIso = new Date(Date.now() - DIAS_RESUELTAS * 86_400_000).toISOString();
    const r = await this.repo.resueltas(filtro, desdeIso, this.resueltas().length, POR_PAGINA);
    this.cargandoResueltas.set(false);
    if (!r.ok) {
      this.errorResueltas.set(r.error);
      return;
    }
    this.resueltas.update(actuales => [...actuales, ...r.datos]);
    this.hayMasResueltas.set(r.datos.length === POR_PAGINA);
  }

  /** Para el enlace "Ver compromiso": el director conserva el CSA que está viendo. */
  protected parametrosCompromiso(actividadId: string): Record<string, string> {
    const csa = this.csa();
    return this.esDirector() && csa ? { actividad: actividadId, csa } : { actividad: actividadId };
  }

  protected plural(n: number, uno: string, varios: string): string {
    return `${n} ${n === 1 ? uno : varios}`;
  }
}
