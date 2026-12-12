// Lógica pura de la pantalla de rutina: sin Angular ni Supabase, para probarla aparte.
import type { Actividad } from '../../datos/actividades.repo';
import type { CatalogoPorEvento, CatalogoRutina, InstanciaRutina, ProyectoMio } from '../../datos/rutina.repo';
import type { PerfilConsola } from '../../nucleo/tipos';
import { compararSemanas, rangoDe } from '../../nucleo/semana';
import { esDueno } from '../../nucleo/csa';
import { esUrlValida } from '../../nucleo/formularios';
import { esAgrupada } from '../../nucleo/cartera';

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
 * Rutina diaria: las casillas se marcan día por día y el CSA la cierra como
 * cualquier otra instancia (con el candado). Las casillas siguen editables,
 * pendiente o hecha, hasta que se selle la semana; solo una saltada las fija.
 * Si queda pendiente al sellarse, cuenta como no hecha.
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
  derivadas: Actividad[];
}

/** 0 = cartera, 1 = cliente, 2 = proyecto. */
export function nivelDe(instancia: InstanciaRutina): 0 | 1 | 2 {
  if (instancia.proyecto_nombre) return 2;
  if (instancia.cliente_nombre) return 1;
  return 0;
}

/**
 * Qué se muestra en la columna "Unidad". Una reunión agrupada (varios
 * proyectos en `proyecto_ids`) muestra su nombre, y abajo el cliente y cuántos
 * proyectos cubre.
 */
export function unidadDe(instancia: InstanciaRutina): { titulo: string; sub: string | null } {
  if (esAgrupada(instancia)) {
    const n = instancia.proyecto_ids?.length ?? 0;
    return {
      titulo: instancia.proyecto_nombre ?? instancia.cliente_nombre ?? 'Reunión',
      sub: [instancia.cliente_nombre, `${n} proyectos`].filter(Boolean).join(' · '),
    };
  }
  if (instancia.proyecto_nombre) {
    return { titulo: instancia.proyecto_nombre, sub: instancia.contraparte_nombre ?? instancia.cliente_nombre };
  }
  if (instancia.cliente_nombre) return { titulo: instancia.cliente_nombre, sub: instancia.contraparte_nombre };
  return { titulo: 'Portafolio', sub: instancia.contraparte_nombre };
}

/**
 * Tooltip de una reunión agrupada: los nombres de sus proyectos (lista madre).
 * null si la fila no es agrupada. Si no se conocen todos los nombres, lo dice.
 */
export function tooltipProyectos(instancia: InstanciaRutina, nombres: ReadonlyMap<string, string>): string | null {
  if (!esAgrupada(instancia)) return null;
  const ids = instancia.proyecto_ids ?? [];
  const conocidos = ids
    .map(id => nombres.get(id))
    .filter((n): n is string => !!n)
    .sort((a, b) => a.localeCompare(b));
  if (!conocidos.length) return `${ids.length} proyectos`;
  const faltan = ids.length - conocidos.length;
  return `Proyectos: ${conocidos.join(', ')}${faltan ? ` y ${faltan} más` : ''}`;
}

/** Ids de los proyectos de las reuniones agrupadas, para pedir sus nombres. */
export function idsDeAgrupadas(instancias: InstanciaRutina[]): string[] {
  return [...new Set(instancias.filter(esAgrupada).flatMap(i => i.proyecto_ids ?? []))];
}

/** Cartera, luego cliente, luego proyecto; dentro de cada nivel, el orden del catálogo. */
export function armarFilas(
  instancias: InstanciaRutina[],
  catalogo: CatalogoRutina[],
  derivadas: Actividad[],
): FilaRutina[] {
  const porId = new Map(catalogo.map(c => [c.id, c]));
  const porInstancia = new Map<string, Actividad[]>();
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
        texto(a.instancia.contraparte_nombre).localeCompare(texto(b.instancia.contraparte_nombre)) ||
        (a.instancia.ocurrencia ?? 1) - (b.instancia.ocurrencia ?? 1),
    );
}

/** El nombre de la fila, con "(2)" si es la segunda del mismo proyecto (o cliente) esa semana. */
export function nombreDeFila(nombre: string, ocurrencia: number | null | undefined): string {
  return ocurrencia && ocurrencia > 1 ? `${nombre} (${ocurrencia})` : nombre;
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
  if (!esDueno(perfil, csaNombre)) return 'otro_csa';
  if (!semana || !semanaActual) return 'sin_semana';
  if (compararSemanas(semana, semanaActual) < 0) return 'semana_sellada';
  return null;
}

/**
 * Reabrir: una instancia hecha o saltada, del CSA dueño, solo en la semana en
 * curso (ni pasadas, que están selladas, ni futuras).
 */
export function puedeReabrir(
  estatus: EstatusInstancia,
  esDuenoDeLaRutina: boolean,
  semana: string | null,
  semanaActual: string | null,
): boolean {
  return estatus !== 'pendiente' && esDuenoDeLaRutina && !!semana && semana === semanaActual;
}

// ─── Formularios de cierre ─────────────────────────────────────────────────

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

// ─── Por evento (mini-sesiones) ────────────────────────────────────────────

export interface Disparador {
  valor: string;
  etiqueta: string;
  /** Bandera roja y crisis: el chip va con el estilo de atención (marino). */
  atencion: boolean;
}

export const DISPARADORES: readonly Disparador[] = [
  { valor: 'bandera_roja', etiqueta: 'Bandera roja', atencion: true },
  { valor: 'pedido_fuera_de_rutina', etiqueta: 'Pedido fuera de rutina', atencion: false },
  { valor: 'evento_de_mercado', etiqueta: 'Evento de mercado', atencion: false },
  { valor: 'crisis', etiqueta: 'Crisis', atencion: true },
  { valor: 'otro', etiqueta: 'Otro', atencion: false },
];

/** El chip de la fila; null en las generadas. Un valor desconocido sale tal cual, neutro. */
export function disparadorDe(valor: string | null | undefined): Disparador | null {
  const v = valor?.trim();
  if (!v) return null;
  return DISPARADORES.find(d => d.valor === v) ?? { valor: v, etiqueta: v, atencion: false };
}

/** Cadencia `por_evento` (tolera "Por evento"). */
export function esPorEvento(cadencia: string | null | undefined): boolean {
  return (cadencia ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_') === 'por_evento';
}

/**
 * Las instancias por evento que el CSA puede crear esta semana: por evento,
 * activas y no eliminadas (así llegan del repo), vigentes (sin `vigente_desde`
 * o desde una semana que ya empezó) y para todos los CSA o asignadas a él. En
 * `orden`. La base revisa lo mismo al crearla.
 */
export function instanciasPorEvento(
  catalogo: CatalogoPorEvento[],
  asignadas: readonly string[],
  semanaActual: string | null,
): CatalogoPorEvento[] {
  if (!semanaActual) return [];
  const suyas = new Set(asignadas);
  return catalogo
    .filter(c => esPorEvento(c.cadencia))
    .filter(c => !c.vigente_desde || compararSemanas(c.vigente_desde, semanaActual) <= 0)
    .filter(c => c.para_todos || suyas.has(c.id))
    .sort((a, b) => a.orden - b.orden);
}

export interface GrupoDeProyectos {
  cliente: string;
  proyectos: { id: string; nombre: string }[];
}

/** El select de proyecto: agrupado por cliente, sin repetir, por nombre. */
export function proyectosPorCliente(proyectos: ProyectoMio[]): GrupoDeProyectos[] {
  const grupos = new Map<string, Map<string, string>>();
  for (const p of proyectos) {
    if (!p.proyecto_id) continue;
    const cliente = p.cliente_nombre?.trim() || 'Sin cliente';
    const grupo = grupos.get(cliente) ?? new Map<string, string>();
    grupo.set(p.proyecto_id, p.proyecto_nombre?.trim() || 'Proyecto sin nombre');
    grupos.set(cliente, grupo);
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([cliente, ps]) => ({
      cliente,
      proyectos: [...ps.entries()].map(([id, nombre]) => ({ id, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre)),
    }));
}

/** El select de cliente: los `cliente_nombre` distintos, por nombre. */
export function clientesDe(proyectos: ProyectoMio[]): string[] {
  return [...new Set(proyectos.map(p => p.cliente_nombre?.trim()).filter((c): c is string => !!c))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export const MAX_QUE_PASO = 500;

export interface FormPorEvento {
  disparador: string;
  proyectoId: string;
  clienteNombre: string;
  quePaso: string;
}

/** Lo que el diálogo puede revisar; la base revisa lo mismo y que el proyecto o cliente sea del CSA. */
export function validarPorEvento(f: FormPorEvento, unidad: string): string | null {
  if (!DISPARADORES.some(d => d.valor === f.disparador)) return 'Elige qué la provocó.';
  if (unidad === 'proyecto' && !f.proyectoId) return 'Elige el proyecto.';
  if (unidad === 'cliente' && !f.clienteNombre) return 'Elige el cliente.';
  const quePaso = f.quePaso.trim();
  if (!quePaso) return 'Escribe qué pasó.';
  if (quePaso.length > MAX_QUE_PASO) return `«¿Qué pasó?» admite hasta ${MAX_QUE_PASO} caracteres.`;
  return null;
}
