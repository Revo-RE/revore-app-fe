import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { SesionConsolaService } from '../../nucleo/sesion-consola.service';
import {
  RutinaRepo,
  type CatalogoPorEvento,
  type CatalogoRutina,
  type InstanciaRutina,
  type PorEventoCreada,
} from '../../datos/rutina.repo';
import { ActividadesRepo, type Actividad } from '../../datos/actividades.repo';
import { EscalamientosRepo, type EscalamientoVivo } from '../../datos/escalamientos.repo';
import type { ErrorConsola } from '../../nucleo/errores';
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
import { BotonPorEventoComponent } from './boton-por-evento.component';
import { NuevaPorEventoComponent } from './nueva-por-evento.component';
import {
  LETRAS_DIA,
  armarFilas,
  casillasBloqueadas,
  diasMarcados,
  disparadorDe,
  estatusDe,
  idsDeAgrupadas,
  instanciasPorEvento,
  leerDias,
  letraDeHoy,
  motivoSoloLectura,
  nombreDeFila,
  puedeReabrir,
  resumir,
  tooltipProyectos,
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
 * En la semana en curso, el CSA registra las instancias por evento ("Nueva
 * mini-sesión"); la base las crea con consolas_crear_por_evento.
 */
@Component({
  selector: 'app-rutina',
  imports: [AvisoErrorComponent, PanelInstanciaComponent, SelectorCsaComponent, BotonPorEventoComponent, NuevaPorEventoComponent],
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

  /** Proyectos para la actividad derivada (ver VistaCsaService.proyectos). */
  protected readonly proyectos = this.vista.proyectos;

  // ─── Datos ──────────────────────────────────────────────────────────────

  protected readonly filas = signal<FilaRutina[]>([]);
  /** Nombres de los proyectos de las reuniones agrupadas (tooltip de "Unidad"). */
  private readonly nombresProyectos = signal<ReadonlyMap<string, string>>(new Map());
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

  // ─── Por evento (mini-sesiones) ─────────────────────────────────────────

  /** Las instancias por evento que el CSA de la sesión puede crear esta semana. */
  protected readonly porEvento = signal<CatalogoPorEvento[]>([]);
  /** Solo el CSA dueño, en la semana en curso, y si hay alguna que le toque. */
  protected readonly puedeCrearPorEvento = computed(
    () => this.vista.esDueno() && this.esSemanaActual() && !this.soloLectura() && this.porEvento().length > 0,
  );
  /** La que se está registrando (diálogo abierto). */
  protected readonly creando = signal<CatalogoPorEvento | null>(null);
  protected readonly aviso = signal<string | null>(null);
  private temporizadorAviso: ReturnType<typeof setTimeout> | undefined;
  private porEventoDe: string | null = null;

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
    // Lo que el CSA puede crear por evento: una vez por usuario y semana en curso.
    effect(() => {
      const usuarioId = this.perfil()?.id;
      const semanaActual = this.semanaActual();
      const dueno = this.vista.esDueno();
      untracked(() => {
        const clave = usuarioId && semanaActual && dueno ? `${usuarioId}|${semanaActual}` : null;
        if (!clave || clave === this.porEventoDe) return;
        this.porEventoDe = clave;
        void this.cargarPorEvento(usuarioId as string, semanaActual as string);
      });
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizadorAviso));
  }

  private async cargarPorEvento(usuarioId: string, semanaActual: string): Promise<void> {
    const r = await this.rutina.porEventoPosibles(usuarioId);
    if (!r.ok) {
      // Sin la lista no hay botón; la rutina sigue funcionando.
      console.warn('[consolas] No se leyeron las instancias por evento', r.error);
      this.porEventoDe = null;
      return;
    }
    this.porEvento.set(instanciasPorEvento(r.datos.catalogo, r.datos.asignadas, semanaActual));
  }

  /** Registrada: aviso, la fila aparece y se abre su panel para agregar la actividad o el escalamiento. */
  protected async alRegistrar(c: PorEventoCreada): Promise<void> {
    this.creando.set(null);
    this.avisar(`Mini-sesión registrada en ${c.semana || this.semanaActual() || 'la semana en curso'}`);
    const semana = this.semana();
    const csa = this.csa();
    if (semana && csa) await this.cargar(semana, csa);
    if (c.instanciaId && this.filas().some(f => f.instancia.id === c.instanciaId)) this.abierta.set(c.instanciaId);
  }

  private avisar(texto: string, ms = 5000): void {
    clearTimeout(this.temporizadorAviso);
    this.aviso.set(texto);
    this.temporizadorAviso = setTimeout(() => this.aviso.set(null), ms);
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

    const [derivadas, nombres] = await Promise.all([
      this.actividades.derivadasDe(instancias.datos.map(i => i.id)),
      this.rutina.nombresDeProyectos(idsDeAgrupadas(instancias.datos)),
    ]);
    if (n !== this.solicitud) return;
    if (!derivadas.ok) {
      this.terminarConError(derivadas.error);
      return;
    }

    this.filas.set(armarFilas(instancias.datos, catalogo.datos, derivadas.datos));
    this.nombresProyectos.set(nombres);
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

  /** Nombre de la instancia, con "(2)" si es la segunda del mismo proyecto esa semana. */
  protected nombre(fila: FilaRutina): string {
    return nombreDeFila(fila.catalogo?.nombre ?? 'Instancia', fila.instancia.ocurrencia);
  }

  /** Chip de qué la provocó (solo las por evento). */
  protected disparador(fila: FilaRutina) {
    return disparadorDe(fila.instancia.disparador);
  }

  protected estatus(fila: FilaRutina) {
    return estatusDe(fila.instancia);
  }

  protected etiquetaEstatus(fila: FilaRutina): string {
    return ETIQUETA_ESTATUS[estatusDe(fila.instancia)];
  }

  protected unidad(fila: FilaRutina) {
    return unidadDe(fila.instancia);
  }

  protected tooltipUnidad(fila: FilaRutina): string | null {
    return tooltipProyectos(fila.instancia, this.nombresProyectos());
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
