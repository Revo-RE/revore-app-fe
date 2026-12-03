import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadisticasRepo, type FilaEstadistica } from '../../datos/estadisticas.repo';
import type { ErrorConsola } from '../../nucleo/errores';
import { RUTA_CONSOLAS } from '../../nucleo/rutas';
import { AvisoErrorComponent } from '../../compartido/aviso-error/aviso-error.component';
import {
  DEFINICIONES,
  colorDeFila,
  colorPorcentaje,
  colorVencidos,
  compromisosPct,
  cuatroSemanas,
  etiquetaCorta,
  filasDeSemana,
  notaSaltadas,
  rutinaBase,
  rutinaPct,
  semanaEnCurso,
  semanasConDatos,
  tarjetas,
  tooltipCompromisos,
  tooltipRutina,
  type BarraSemana,
} from './estadisticas.logica';

/**
 * Estadísticas (vista del director): cada CSA medido con las mismas filas que
 * ya llena. Una sola fuente: consolas_estadisticas (solo directores). Solo lectura.
 */
@Component({
  selector: 'app-estadisticas',
  imports: [AvisoErrorComponent, RouterLink],
  templateUrl: './estadisticas.component.html',
  styleUrl: './estadisticas.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EstadisticasComponent {
  private readonly repo = inject(EstadisticasRepo);

  protected readonly definiciones = DEFINICIONES;
  protected readonly rutaCompromisos = `${RUTA_CONSOLAS}/csa/compromisos`;

  /** Chips: las semanas de la primera carga (las 4 que terminan en la en curso), fijas. */
  protected readonly semanas = signal<string[]>([]);
  protected readonly semanaElegida = signal<string | null>(null);
  /** Respuesta de la base para la semana elegida: sus 4 semanas, todos los CSAs. */
  private readonly filas = signal<FilaEstadistica[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal<ErrorConsola | null>(null);

  protected readonly filasSemana = computed(() => {
    const semana = this.semanaElegida();
    return semana ? filasDeSemana(this.filas(), semana) : [];
  });
  protected readonly tarjetas = computed(() => tarjetas(this.filasSemana()));
  protected readonly enCurso = computed(() => this.tarjetas().enCurso);
  private readonly barrasPorCsa = computed(() => {
    const filas = this.filas();
    return new Map(this.filasSemana().map(f => [f.csa_nombre, cuatroSemanas(filas, f.csa_nombre)]));
  });

  private solicitud = 0;

  constructor() {
    void this.cargarInicial();
  }

  // ─── Carga ──────────────────────────────────────────────────────────────

  /** Sin semana: la base regresa las 4 que terminan en la semana en curso. */
  protected async cargarInicial(): Promise<void> {
    const n = ++this.solicitud;
    this.cargando.set(true);
    this.error.set(null);
    const r = await this.repo.cuatroSemanas();
    if (n !== this.solicitud) return;
    this.cargando.set(false);
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    this.filas.set(r.datos);
    this.semanas.set(semanasConDatos(r.datos));
    this.semanaElegida.set(semanaEnCurso(r.datos));
  }

  /** Otra semana: la columna "4 semanas" termina en ella. */
  protected async elegir(semana: string): Promise<void> {
    if (semana === this.semanaElegida() && !this.error()) return;
    const n = ++this.solicitud;
    this.semanaElegida.set(semana);
    this.cargando.set(true);
    this.error.set(null);
    const r = await this.repo.cuatroSemanas(semana);
    if (n !== this.solicitud) return;
    this.cargando.set(false);
    if (r.ok) this.filas.set(r.datos);
    else this.error.set(r.error);
  }

  protected reintentar(): void {
    const semana = this.semanaElegida();
    if (semana && this.semanas().length) void this.elegir(semana);
    else void this.cargarInicial();
  }

  // ─── Para la plantilla ──────────────────────────────────────────────────

  protected readonly etiquetaCorta = etiquetaCorta;
  protected readonly colorDeFila = colorDeFila;
  protected readonly tooltipRutina = tooltipRutina;
  protected readonly tooltipCompromisos = tooltipCompromisos;
  protected readonly notaSaltadas = notaSaltadas;
  protected readonly rutinaBase = rutinaBase;

  protected texto(pct: number | null): string {
    return pct === null ? '—' : `${pct}%`;
  }

  protected rutinaPct(f: FilaEstadistica): number | null {
    return rutinaPct(f);
  }

  protected compromisosPct(f: FilaEstadistica): number | null {
    return compromisosPct(f);
  }

  protected colorRutina(f: FilaEstadistica) {
    return colorPorcentaje(rutinaPct(f), f.en_curso);
  }

  protected colorCompromisos(f: FilaEstadistica) {
    return colorPorcentaje(compromisosPct(f), f.en_curso);
  }

  protected colorVencidos(f: FilaEstadistica) {
    return colorVencidos(f.vencidos_sin_gestion, f.en_curso);
  }

  protected colorTarjeta(pct: number | null) {
    return colorPorcentaje(pct, this.enCurso());
  }

  protected barras(csa: string): BarraSemana[] {
    return this.barrasPorCsa().get(csa) ?? [];
  }
}
