import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { SesionConsolaService } from '../../nucleo/sesion-consola.service';
import { RutinaRepo, type CatalogoRutina, type InstanciaRutina, type ProyectoDelCsa } from '../../datos/rutina.repo';
import { ActividadesRepo, type Actividad } from '../../datos/actividades.repo';
import { EscalamientosRepo, type EscalamientoVivo } from '../../datos/escalamientos.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { CSA_PRUEBA } from '../../nucleo/tipos';
import { VistaCsaService } from '../../compartido/vista-csa.service';
import { SelectorCsaComponent } from '../../compartido/selector-csa/selector-csa.component';
import {
  compararSemanas,
  esSemanaValida,
  etiquetaDia,
  etiquetaRango,
  fechaEnMexico,
  semanaAnterior,
  semanaSiguiente,
} from '../../nucleo/semana';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import { PanelInstanciaComponent } from './panel-instancia.component';
import {
  LETRAS_DIA,
  armarFilas,
  casillasBloqueadas,
  diasMarcados,
  estatusDe,
  leerDias,
  letraDeHoy,
  motivoSoloLectura,
  puedeReabrir,
  resumir,
  unidadDe,
  type FilaRutina,
  type LetraDia,
  type MotivoSoloLectura,
} from './rutina.logica';

const ETIQUETA_ESTATUS = { pendiente: 'Pendiente', hecha: 'Hecha', saltada: 'Saltada' } as const;
const NOMBRE_DIA: Record<LetraDia, string> = { L: 'lunes', M: 'martes', X: 'miércoles', J: 'jueves', V: 'viernes' };

/**
 * Rutina de la semana (mockup CSA 04). El CSA ve y cierra la suya; el director
 * elige un CSA y la ve en solo lectura. Las semanas pasadas son de solo lectura.
 */
@Component({
  selector: 'app-rutina',
  imports: [AvisoErrorComponent, PanelInstanciaComponent, SelectorCsaComponent],
  providers: [VistaCsaService],
  templateUrl: './rutina.component.html',
  styleUrl: './rutina.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RutinaComponent {
  private readonly sesion = inject(SesionConsolaService);
  private readonly rutina = inject(RutinaRepo);
  private readonly actividades = inject(ActividadesRepo);
  private readonly escalamientosRepo = inject(EscalamientosRepo);
  private readonly vista = inject(VistaCsaService);
  private readonly parametros = this.vista.parametros;

  protected readonly perfil = this.sesion.perfil;
  protected readonly esPrueba = this.sesion.esPrueba;
  protected readonly semanaActual = this.sesion.semanaActual;
  protected readonly errorSemana = this.sesion.errorSemana;

  protected readonly letras = LETRAS_DIA;
  private readonly hoy = fechaEnMexico(new Date());

  // ─── Semana ─────────────────────────────────────────────────────────────

  /** `?semana=` si es válida; si no, la semana en curso según la base. */
  protected readonly semana = computed(() => {
    const pedida = this.parametros()?.get('semana');
    return pedida && esSemanaValida(pedida) ? pedida : this.semanaActual();
  });
  protected readonly rango = computed(() => {
    const semana = this.semana();
    return semana ? etiquetaRango(semana) : '';
  });
  protected readonly esSemanaActual = computed(() => this.semana() === this.semanaActual());
  protected readonly letraHoy = computed(() => {
    const semana = this.semana();
    return semana ? letraDeHoy(semana, this.hoy) : null;
  });

  // ─── CSA ────────────────────────────────────────────────────────────────

  /** El CSA cuya rutina se ve: el propio para un CSA; el elegido para el director. */
  protected readonly csa = this.vista.csa;
  protected readonly sinCsaNombre = computed(() => this.perfil()?.rol === 'csa' && !this.perfil()?.csa_nombre);

  /**
   * Proyectos que se ofrecen al crear una actividad derivada: los del CSA en su
   * rutina de la semana en curso. El CSA de prueba no tiene (nunca toca proyectos reales).
   */
  protected readonly proyectos = signal<ProyectoDelCsa[]>([]);

  // ─── Datos ──────────────────────────────────────────────────────────────

  protected readonly filas = signal<FilaRutina[]>([]);
  protected readonly escalamientos = signal<EscalamientoVivo[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);
  protected readonly abierta = signal<string | null>(null);
  protected readonly guardandoDias = signal<string | null>(null);
  /** Error de casillas, con la fila donde ocurrió (se muestra debajo de esa fila). */
  protected readonly errorDias = signal<{ id: string; error: ErrorConsola } | null>(null);

  protected readonly resumen = computed(() => resumir(this.filas()));
  protected readonly soloLectura = computed<MotivoSoloLectura>(() =>
    motivoSoloLectura(this.perfil(), this.csa(), this.semana(), this.semanaActual()),
  );
  protected readonly creadoPor = computed(() => {
    const perfil = this.perfil();
    return perfil ? `${perfil.rol}:${perfil.csa_nombre ?? perfil.nombre}` : '';
  });

  private catalogo: CatalogoRutina[] | null = null;
  private solicitud = 0;

  constructor() {
    effect(() => {
      const semana = this.semana();
      const csa = this.csa();
      untracked(() => {
        this.abierta.set(null);
        this.errorDias.set(null);
        if (semana && csa) void this.cargar(semana, csa);
        else this.filas.set([]);
      });
    });
    effect(() => {
      const semanaActual = this.semanaActual();
      const csa = this.csa();
      const dueno = this.vista.esDueno();
      untracked(() => void this.cargarProyectos(semanaActual, csa, dueno));
    });
  }

  private async cargarProyectos(semanaActual: string | null, csa: string | null, dueno: boolean): Promise<void> {
    this.proyectos.set([]);
    if (!semanaActual || !csa || !dueno || csa === CSA_PRUEBA) return;
    const r = await this.rutina.proyectosDeSemana(semanaActual, csa);
    // Si falla, el selector queda en "Ninguno": la actividad se puede crear sin proyecto.
    if (r.ok) this.proyectos.set(r.datos);
  }

  // ─── Carga ──────────────────────────────────────────────────────────────

  private async cargar(semana: string, csa: string): Promise<void> {
    const n = ++this.solicitud;
    this.cargando.set(true);
    this.error.set(null);

    const [catalogo, instancias, escalamientos] = await Promise.all([
      this.catalogo ? Promise.resolve({ ok: true as const, datos: this.catalogo }) : this.rutina.catalogo(),
      this.rutina.instanciasDeSemana(semana, csa),
      this.escalamientosRepo.vivosDeCsa(csa),
    ]);
    if (n !== this.solicitud) return;
    if (!catalogo.ok || !instancias.ok || !escalamientos.ok) {
      const primero = [catalogo, instancias, escalamientos].find(r => !r.ok);
      this.terminarConError(primero && !primero.ok ? primero.error : null);
      return;
    }
    this.catalogo = catalogo.datos;

    const derivadas = await this.actividades.derivadasDe(instancias.datos.map(i => i.id));
    if (n !== this.solicitud) return;
    if (!derivadas.ok) {
      this.terminarConError(derivadas.error);
      return;
    }

    this.filas.set(armarFilas(instancias.datos, catalogo.datos, derivadas.datos));
    this.escalamientos.set(escalamientos.datos);
    this.cargando.set(false);
  }

  private terminarConError(error: ErrorConsola | null): void {
    this.error.set(error);
    this.filas.set([]);
    this.escalamientos.set([]);
    this.cargando.set(false);
  }

  /** Recarga la semana en curso (por si cambió) y la rutina. */
  protected async recargar(): Promise<void> {
    await this.sesion.cargarSemanaActual();
    const semana = this.semana();
    const csa = this.csa();
    if (semana && csa) await this.cargar(semana, csa);
  }

  // ─── Navegación ─────────────────────────────────────────────────────────

  protected irASemana(delta: -1 | 1): void {
    const semana = this.semana();
    if (!semana) return;
    this.navegar({ semana: delta < 0 ? semanaAnterior(semana) : semanaSiguiente(semana) });
  }

  protected irASemanaActual(): void {
    this.navegar({ semana: null });
  }

  private navegar(queryParams: Record<string, string | null>): void {
    this.vista.navegar(queryParams);
  }

  // ─── Filas ──────────────────────────────────────────────────────────────

  protected alternarPanel(id: string): void {
    this.abierta.update(actual => (actual === id ? null : id));
  }

  protected reemplazar(instancia: InstanciaRutina): void {
    this.filas.update(filas => filas.map(f => (f.instancia.id === instancia.id ? { ...f, instancia } : f)));
  }

  protected reabrible(fila: FilaRutina): boolean {
    return puedeReabrir(estatusDe(fila.instancia), this.vista.esDueno(), this.semana(), this.semanaActual());
  }

  protected agregarDerivada(actividad: Actividad): void {
    this.filas.update(filas =>
      filas.map(f => (f.instancia.id === actividad.instancia_id ? { ...f, derivadas: [...f.derivadas, actividad] } : f)),
    );
  }

  protected esDiaria(fila: FilaRutina): boolean {
    return fila.catalogo?.cadencia === 'diaria';
  }

  protected dias(fila: FilaRutina) {
    return leerDias(fila.instancia.dias);
  }

  protected puedeMarcarDias(fila: FilaRutina): boolean {
    return this.porQueNoMarcarDias(fila) === null;
  }

  /** null si se puede marcar; si no, el motivo (va en el tooltip de la casilla). */
  protected porQueNoMarcarDias(fila: FilaRutina): string | null {
    const soloLectura = this.soloLectura();
    if (soloLectura) return this.textoSoloLectura(soloLectura);
    if (casillasBloqueadas(estatusDe(fila.instancia))) return 'La instancia se saltó.';
    if (this.guardandoDias() !== null) return 'Guardando…';
    return null;
  }

  protected diasMarcados(fila: FilaRutina): number {
    return diasMarcados(leerDias(fila.instancia.dias));
  }

  protected tituloDia(fila: FilaRutina, letra: LetraDia): string {
    const motivo = this.porQueNoMarcarDias(fila);
    if (motivo) return motivo;
    return `${this.dias(fila)[letra] ? 'Desmarcar' : 'Marcar'} ${NOMBRE_DIA[letra]}`;
  }

  protected async alternarDia(fila: FilaRutina, letra: LetraDia): Promise<void> {
    const actuales = leerDias(fila.instancia.dias);
    this.guardandoDias.set(fila.instancia.id);
    this.errorDias.set(null);
    const r = await this.rutina.marcarDias(fila.instancia.id, { ...actuales, [letra]: !actuales[letra] });
    this.guardandoDias.set(null);
    if (r.ok) {
      this.reemplazar(r.datos);
      return;
    }
    console.warn('[consolas] No se guardaron las casillas', r.error);
    this.errorDias.set({ id: fila.instancia.id, error: r.error });
    if (r.error.tipo === 'sellado' || r.error.tipo === 'sin_efecto') void this.recargar();
  }

  // ─── Textos ─────────────────────────────────────────────────────────────

  protected estatus(fila: FilaRutina) {
    return estatusDe(fila.instancia);
  }

  protected etiquetaEstatus(fila: FilaRutina): string {
    return ETIQUETA_ESTATUS[estatusDe(fila.instancia)];
  }

  protected unidad(fila: FilaRutina) {
    return unidadDe(fila.instancia);
  }

  protected dia(fila: FilaRutina): string {
    if (fila.instancia.fecha_objetivo) return etiquetaDia(fila.instancia.fecha_objetivo);
    return fila.catalogo?.dia_sugerido ?? '—';
  }

  protected textoSoloLectura(motivo: Exclude<MotivoSoloLectura, null>): string {
    switch (motivo) {
      case 'otro_csa':
        return `Estás viendo la rutina de ${this.csa() ?? 'otro CSA'}.`;
      case 'semana_sellada':
        return 'Semana sellada: el histórico no se edita.';
      case 'sin_semana':
        return 'No se pudo saber la semana en curso.';
    }
  }

  protected readonly textoVacio = computed(() => {
    const semana = this.semana();
    const actual = this.semanaActual();
    if (semana && actual && compararSemanas(semana, actual) > 0) {
      return 'Esta semana todavía no se genera. La rutina se genera los lunes a las 6:00 (hora del centro de México).';
    }
    if (semana === actual) {
      return `La rutina de esta semana no tiene filas para ${this.csa()}. El generador corre los lunes a las 6:00 (hora del centro de México).`;
    }
    return `No hay rutina registrada para ${this.csa()} en la semana ${semana}.`;
  });
}
