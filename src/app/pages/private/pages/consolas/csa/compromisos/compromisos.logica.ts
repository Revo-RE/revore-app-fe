// Lógica pura de Compromisos y actividades (mockup CSA 03). Sin Angular ni Supabase.
import type { Actividad, CambiosActividad } from '../../datos/actividades.repo';
import { esUrlValida, textoONulo } from '../../nucleo/formularios';

/** Ventana de "por vencer": vencidas más las que vencen en los próximos 7 días. */
export const DIAS_POR_VENCER = 7;

export type FiltroCompromisos = 'todos' | 'por_vencer' | 'verificables' | 'cualitativos' | 'checklist' | 'cerrados';

export const FILTROS: readonly { valor: FiltroCompromisos; etiqueta: string }[] = [
  { valor: 'todos', etiqueta: 'Todos' },
  { valor: 'por_vencer', etiqueta: 'Vencidos y por vencer' },
  { valor: 'verificables', etiqueta: 'Verificables por dato' },
  { valor: 'cualitativos', etiqueta: 'Cualitativos' },
  { valor: 'checklist', etiqueta: 'De checklist' },
  { valor: 'cerrados', etiqueta: 'Cerrados' },
];

const ETIQUETA_ESTATUS: Record<string, string> = {
  pendiente: 'Pendiente',
  en_proceso: 'En proceso',
  cumplida: 'Cumplida',
  no_cumplida: 'No cumplida',
  cancelada: 'Cancelada',
};

export function etiquetaEstatus(estatus: string): string {
  return ETIQUETA_ESTATUS[estatus] || estatus;
}

/** Lo que el CSA puede asignar. "Cancelada" espera su columna de motivo (decisión 8). */
export const ESTATUS_ASIGNABLES = ['pendiente', 'en_proceso', 'cumplida', 'no_cumplida'] as const;

export function estaAbierta(a: Pick<Actividad, 'estatus'>): boolean {
  return a.estatus === 'pendiente' || a.estatus === 'en_proceso';
}

/** Días de calendario de hoy a la fecha de vencimiento (negativo si ya pasó). */
export function diasHasta(vence: string | null, hoy: string): number | null {
  if (!vence) return null;
  return Math.round((Date.parse(vence) - Date.parse(hoy)) / 86_400_000);
}

export function esVencida(a: Actividad, hoy: string): boolean {
  const dias = diasHasta(a.vence, hoy);
  return estaAbierta(a) && dias !== null && dias < 0;
}

export function esPorVencer(a: Actividad, hoy: string): boolean {
  const dias = diasHasta(a.vence, hoy);
  return estaAbierta(a) && dias !== null && dias <= DIAS_POR_VENCER;
}

/** Se puede verificar contra un dato (automática o con métrica canónica). */
export function esVerificable(a: Actividad): boolean {
  return a.verificacion === 'automatica' || !!a.metrica_canonica;
}

/** Filtra las abiertas. "Cerrados" se carga aparte y no pasa por aquí. */
export function filtrar(abiertas: Actividad[], filtro: FiltroCompromisos, hoy: string): Actividad[] {
  switch (filtro) {
    case 'por_vencer':
      return abiertas.filter(a => esPorVencer(a, hoy));
    case 'verificables':
      return abiertas.filter(esVerificable);
    case 'cualitativos':
      return abiertas.filter(a => !esVerificable(a));
    case 'checklist':
      return abiertas.filter(a => a.origen === 'checklist');
    default:
      return abiertas;
  }
}

export interface ResumenCompromisos {
  abiertos: number;
  vencidos: number;
  /** Cualitativos (sin dato que los verifique) vencidos o por vencer: piden una conversación. */
  esperanConversacion: number;
}

export function resumirCompromisos(abiertas: Actividad[], hoy: string): ResumenCompromisos {
  return {
    abiertos: abiertas.length,
    vencidos: abiertas.filter(a => esVencida(a, hoy)).length,
    esperanConversacion: abiertas.filter(a => !esVerificable(a) && esPorVencer(a, hoy)).length,
  };
}

/** Vencidas primero, luego por fecha; sin fecha al final. */
export function ordenarAbiertas(lista: Actividad[]): Actividad[] {
  return [...lista].sort((a, b) => {
    if (a.vence && b.vence) return a.vence.localeCompare(b.vence) || a.titulo.localeCompare(b.titulo);
    if (a.vence) return -1;
    if (b.vence) return 1;
    return a.titulo.localeCompare(b.titulo);
  });
}

/** Ej. 'hoy', 'mañana', 'ayer', 'en 3 días', 'hace 4 días'. */
export function textoVence(vence: string | null, hoy: string): string {
  const dias = diasHasta(vence, hoy);
  if (dias === null) return '';
  if (dias === 0) return 'hoy';
  if (dias === 1) return 'mañana';
  if (dias === -1) return 'ayer';
  return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
}

const ETIQUETA_ORIGEN: Record<string, string> = {
  rutina: 'de la rutina',
  checklist: 'de checklist',
  junta: 'de junta',
  analisis: 'de análisis',
  manual: 'manual',
};

/** Segunda línea de la acción: proyecto, cliente y de dónde salió. */
export function subtitulo(a: Actividad): string {
  const partes: string[] = [];
  if (a.proyecto_nombre) partes.push(a.proyecto_nombre);
  if (a.cliente_nombre && a.cliente_nombre !== a.proyecto_nombre) partes.push(a.cliente_nombre);
  const origen = ETIQUETA_ORIGEN[a.origen] ?? a.origen;
  partes.push(a.origen === 'checklist' && a.bloque ? `${origen} · bloque ${a.bloque}` : origen);
  return partes.join(' · ');
}

// ─── Edición ───────────────────────────────────────────────────────────────

export interface FormCambios {
  estatus: string;
  vence: string;
  responsableRol: string;
  responsableId: string | null;
  evidenciaUrl: string;
  detalle: string;
}

export function formDesde(a: Actividad): FormCambios {
  return {
    estatus: a.estatus,
    vence: a.vence ?? '',
    responsableRol: a.responsable_rol ?? '',
    responsableId: a.responsable_id,
    evidenciaUrl: a.evidencia_url ?? '',
    detalle: a.detalle ?? '',
  };
}

export function validarCambios(f: FormCambios): string | null {
  if (!(ESTATUS_ASIGNABLES as readonly string[]).includes(f.estatus)) return 'Elige un estado.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.vence)) return 'Elige la fecha compromiso.';
  if (!f.responsableRol) return 'Elige el rol del responsable.';
  if (f.evidenciaUrl.trim() && !esUrlValida(f.evidenciaUrl)) return 'La liga debe empezar con https://.';
  return null;
}

/** Solo lo que cambió: la base recibe lo mínimo y `actualizado_en` no se mueve en vano. */
export function diferencias(original: Actividad, f: FormCambios): CambiosActividad {
  const cambios: CambiosActividad = {};
  if (f.estatus !== original.estatus) cambios.estatus = f.estatus;
  if (f.vence !== (original.vence ?? '')) cambios.vence = f.vence;
  if (f.responsableRol !== (original.responsable_rol ?? '')) cambios.responsable_rol = f.responsableRol;
  if (f.responsableId !== original.responsable_id) cambios.responsable_id = f.responsableId;
  const evidencia = textoONulo(f.evidenciaUrl);
  if (evidencia !== original.evidencia_url) cambios.evidencia_url = evidencia;
  const detalle = textoONulo(f.detalle);
  if (detalle !== original.detalle) cambios.detalle = detalle;
  return cambios;
}
