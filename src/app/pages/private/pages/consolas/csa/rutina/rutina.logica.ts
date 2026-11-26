// Lógica pura de la pantalla de rutina: sin Angular ni Supabase, para probarla aparte.
import type { ActividadDerivada } from '../../datos/actividades.repo';
import type { CatalogoRutina, InstanciaRutina } from '../../datos/rutina.repo';
import { CSA_PRUEBA, PREFIJO_PRUEBA, type PerfilConsola } from '../../nucleo/tipos';
import { compararSemanas, rangoDe } from '../../nucleo/semana';

// ─── Casillas de la rutina diaria ──────────────────────────────────────────

export const LETRAS_DIA = ['L', 'M', 'X', 'J', 'V'] as const;
export type LetraDia = (typeof LETRAS_DIA)[number];
export type DiasRutina = Record<LetraDia, boolean>;

/** Lee el jsonb `dias` ({"L":true,…}); lo que falte o no sea booleano cuenta como falso. */
export function leerDias(valor: unknown): DiasRutina {
  const fuente = valor !== null && typeof valor === 'object' ? (valor as Record<string, unknown>) : {};
  return { L: fuente['L'] === true, M: fuente['M'] === true, X: fuente['X'] === true, J: fuente['J'] === true, V: fuente['V'] === true };
}

export function diasMarcados(dias: DiasRutina): number {
  return LETRAS_DIA.filter(l => dias[l]).length;
}

/**
 * Rutina diaria (decisión 26 nov): la base la marca hecha en cuanto se registra
 * una casilla, y las casillas siguen editables hasta que se selle la semana.
 * Solo una instancia saltada deja las casillas fijas.
 */
export function casillasBloqueadas(estatus: EstatusInstancia): boolean {
  return estatus === 'saltada';
}

/** Letra del día de hoy si cae de lunes a viernes de esa semana. */
export function letraDeHoy(semana: string, hoy: string): LetraDia | null {
  const { lunes } = rangoDe(semana);
  const dias = Math.round((Date.parse(hoy) - Date.parse(lunes)) / 86_400_000);
  return dias >= 0 && dias < 5 ? LETRAS_DIA[dias] : null;
}

// ─── Filas de la tabla ─────────────────────────────────────────────────────

export type EstatusInstancia = 'pendiente' | 'hecha' | 'saltada';

export function estatusDe(instancia: InstanciaRutina): EstatusInstancia {
  return instancia.estatus === 'hecha' || instancia.estatus === 'saltada' ? instancia.estatus : 'pendiente';
}

export interface FilaRutina {
  instancia: InstanciaRutina;
  catalogo: CatalogoRutina | undefined;
  derivadas: ActividadDerivada[];
}

/** 0 = cartera, 1 = cliente, 2 = proyecto. */
export function nivelDe(instancia: InstanciaRutina): 0 | 1 | 2 {
  if (instancia.proyecto_nombre) return 2;
  if (instancia.cliente_nombre) return 1;
  return 0;
}

/** Qué se muestra en la columna "Unidad". */
export function unidadDe(instancia: InstanciaRutina): { titulo: string; sub: string | null } {
  if (instancia.proyecto_nombre) {
    return { titulo: instancia.proyecto_nombre, sub: instancia.contraparte_nombre ?? instancia.cliente_nombre };
  }
  if (instancia.cliente_nombre) return { titulo: instancia.cliente_nombre, sub: instancia.contraparte_nombre };
  return { titulo: 'Portafolio', sub: instancia.contraparte_nombre };
}

/** Cartera, luego cliente, luego proyecto; dentro de cada nivel, el orden del catálogo. */
export function armarFilas(
  instancias: InstanciaRutina[],
  catalogo: CatalogoRutina[],
  derivadas: ActividadDerivada[],
): FilaRutina[] {
  const porId = new Map(catalogo.map(c => [c.id, c]));
  const porInstancia = new Map<string, ActividadDerivada[]>();
  for (const a of derivadas) {
    if (!a.instancia_id) continue;
    porInstancia.set(a.instancia_id, [...(porInstancia.get(a.instancia_id) ?? []), a]);
  }
  const texto = (v: string | null) => v ?? '';
  return instancias
    .map(instancia => ({
      instancia,
      catalogo: porId.get(instancia.catalogo_id),
      derivadas: porInstancia.get(instancia.id) ?? [],
    }))
    .sort(
      (a, b) =>
        nivelDe(a.instancia) - nivelDe(b.instancia) ||
        (a.catalogo?.orden ?? 999) - (b.catalogo?.orden ?? 999) ||
        texto(a.instancia.cliente_nombre).localeCompare(texto(b.instancia.cliente_nombre)) ||
        texto(a.instancia.proyecto_nombre).localeCompare(texto(b.instancia.proyecto_nombre)) ||
        texto(a.instancia.contraparte_nombre).localeCompare(texto(b.instancia.contraparte_nombre)),
    );
}

export interface ResumenRutina {
  total: number;
  hechas: number;
  saltadas: number;
  pendientes: number;
  sinHallazgos: number;
  /** Hechas entre total, en %, redondeado. */
  cumplimiento: number;
}

export function resumir(filas: FilaRutina[]): ResumenRutina {
  const total = filas.length;
  let hechas = 0;
  let saltadas = 0;
  let sinHallazgos = 0;
  for (const { instancia } of filas) {
    const estatus = estatusDe(instancia);
    if (estatus === 'hecha') {
      hechas++;
      if (instancia.sin_hallazgos) sinHallazgos++;
    } else if (estatus === 'saltada') {
      saltadas++;
    }
  }
  return {
    total,
    hechas,
    saltadas,
    pendientes: total - hechas - saltadas,
    sinHallazgos,
    cumplimiento: total ? Math.round((hechas / total) * 100) : 0,
  };
}

// ─── Quién puede escribir ──────────────────────────────────────────────────

export type MotivoSoloLectura = 'otro_csa' | 'semana_sellada' | 'sin_semana' | null;

/**
 * La pantalla deja escribir solo al CSA dueño de la rutina, en la semana en
 * curso o una futura. Es experiencia de uso: la base decide (RLS y sellado).
 */
export function motivoSoloLectura(
  perfil: PerfilConsola | null,
  csaNombre: string | null,
  semana: string | null,
  semanaActual: string | null,
): MotivoSoloLectura {
  if (!perfil || perfil.rol !== 'csa' || !csaNombre || perfil.csa_nombre !== csaNombre) return 'otro_csa';
  if (!semana || !semanaActual) return 'sin_semana';
  if (compararSemanas(semana, semanaActual) < 0) return 'semana_sellada';
  return null;
}

/** Los CSAs que ve el director: sin el CSA de prueba, salvo que lo pida. */
export function csasVisibles(todos: string[], incluirPrueba: boolean): string[] {
  return incluirPrueba ? todos : todos.filter(n => n !== CSA_PRUEBA);
}

// ─── Formularios ───────────────────────────────────────────────────────────

export function esUrlValida(texto: string): boolean {
  try {
    return new URL(texto.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

export interface FormHecha {
  modo: 'evidencia' | 'sin_hallazgos';
  evidenciaUrl: string;
  justificacion: string;
}

/** Valida lo que el formulario puede saber. La actividad derivada la revisa la base. */
export function validarHecha(f: FormHecha): string | null {
  const url = f.evidenciaUrl.trim();
  if (f.modo === 'evidencia') {
    if (!url) return 'Agrega la liga del reporte o la minuta.';
    if (!esUrlValida(url)) return 'La liga debe empezar con https://.';
    return null;
  }
  if (!f.justificacion.trim()) return 'Escribe la justificación de «sin hallazgos».';
  if (url && !esUrlValida(url)) return 'La liga debe empezar con https://.';
  return null;
}

export function validarSalto(motivo: string): string | null {
  return motivo.trim() ? null : 'Escribe el motivo para saltarla.';
}

export interface FormDerivada {
  titulo: string;
  metricaExito: string;
  responsableRol: string;
  vence: string;
}

export function validarDerivada(f: FormDerivada): string | null {
  if (!f.titulo.trim()) return 'Escribe la acción concreta.';
  if (!f.responsableRol) return 'Elige quién es responsable.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.vence)) return 'Elige la fecha compromiso.';
  if (!f.metricaExito.trim()) return 'Escribe la métrica de éxito.';
  return null;
}

/** Las actividades del CSA de prueba siempre empiezan con "[PRUEBA]". */
export function tituloFinal(titulo: string, esPrueba: boolean): string {
  const limpio = titulo.trim();
  if (!esPrueba || limpio.startsWith(PREFIJO_PRUEBA)) return limpio;
  return `${PREFIJO_PRUEBA} ${limpio}`;
}

/** Roles válidos de `actividades.responsable_rol` (CHECK de la tabla). */
export const ROLES_RESPONSABLE: { valor: string; etiqueta: string }[] = [
  { valor: 'direccion', etiqueta: 'Dirección' },
  { valor: 'gerente', etiqueta: 'Gerente' },
  { valor: 'asesor', etiqueta: 'Asesor' },
  { valor: 'csa', etiqueta: 'CSA' },
  { valor: 'agencia', etiqueta: 'Agencia' },
  { valor: 'proveedor', etiqueta: 'Proveedor' },
  { valor: 'area_revo', etiqueta: 'Área Revo' },
  { valor: 'tech', etiqueta: 'Tech' },
];
