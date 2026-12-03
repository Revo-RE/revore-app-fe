// Lógica pura de Compromisos y actividades (mockup CSA 03). Sin Angular ni Supabase.
import { SIN_VALOR, type Actividad, type CambiosActividad, type FilaOpciones } from '../../datos/actividades.repo';
import { esAgrupada, type Cartera } from '../../nucleo/cartera';
import { esUrlValida, textoONulo } from '../../nucleo/formularios';
import { ROLES_RESPONSABLE } from '../../compartido/form-actividad/actividad.logica';

// ─── Estados ───────────────────────────────────────────────────────────────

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

/** Lo que el CSA puede asignar y filtrar. "Cancelada" espera su columna de motivo (decisión 8). */
export const ESTATUS_ASIGNABLES = ['pendiente', 'en_proceso', 'cumplida', 'no_cumplida'] as const;
export type EstadoFiltro = (typeof ESTATUS_ASIGNABLES)[number];
const ABIERTOS: readonly EstadoFiltro[] = ['pendiente', 'en_proceso'];
const CERRADOS: readonly EstadoFiltro[] = ['cumplida', 'no_cumplida'];

export function estaAbierta(a: Pick<Actividad, 'estatus'>): boolean {
  return a.estatus === 'pendiente' || a.estatus === 'en_proceso';
}

// ─── Fechas ────────────────────────────────────────────────────────────────

/** Días de calendario de hoy a la fecha de vencimiento (negativo si ya pasó). */
export function diasHasta(vence: string | null, hoy: string): number | null {
  if (!vence) return null;
  return Math.round((Date.parse(vence) - Date.parse(hoy)) / 86_400_000);
}

/** "Vence < hoy" (fecha de México), sin importar el estado. */
export function venceAntesDeHoy(a: Pick<Actividad, 'vence'>, hoy: string): boolean {
  return !!a.vence && a.vence < hoy;
}

export function esVencida(a: Actividad, hoy: string): boolean {
  return estaAbierta(a) && venceAntesDeHoy(a, hoy);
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

/** Vencidas primero, luego por fecha; sin fecha al final. */
export function ordenarAbiertas(lista: Actividad[]): Actividad[] {
  return [...lista].sort((a, b) => {
    if (a.vence && b.vence) return a.vence.localeCompare(b.vence) || a.titulo.localeCompare(b.titulo);
    if (a.vence) return -1;
    if (b.vence) return 1;
    return a.titulo.localeCompare(b.titulo);
  });
}

// ─── Filtros (en la URL) ───────────────────────────────────────────────────

export interface FiltrosCompromisos {
  /** Vacío = los cuatro estados. */
  estados: EstadoFiltro[];
  rol: string | null;
  /** id de persona, o SIN_VALOR. */
  persona: string | null;
  /** id de proyecto, o SIN_VALOR. */
  proyecto: string | null;
  soloVencidos: boolean;
}

export const FILTROS_POR_OMISION: FiltrosCompromisos = {
  estados: [...ABIERTOS],
  rol: null,
  persona: null,
  proyecto: null,
  soloVencidos: false,
};

const TODOS = 'todos';
const ROLES_VALIDOS = new Set(ROLES_RESPONSABLE.map(r => r.valor));

function mismosEstados(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every(e => b.includes(e));
}

/**
 * Lee los filtros de la URL. `estado` ausente = Pendiente + En proceso;
 * `estado=todos` = los cuatro; si no, lista separada por comas.
 */
export function filtrosDesdeParametros(p: { get(clave: string): string | null } | undefined): FiltrosCompromisos {
  if (!p) return { ...FILTROS_POR_OMISION };
  const estado = p.get('estado');
  let estados: EstadoFiltro[];
  if (estado === null) estados = [...ABIERTOS];
  else if (estado === TODOS) estados = [];
  else {
    estados = estado.split(',').filter((e): e is EstadoFiltro => (ESTATUS_ASIGNABLES as readonly string[]).includes(e));
    if (!estados.length) estados = [...ABIERTOS];
  }
  const rol = p.get('rol');
  return {
    estados,
    rol: rol && ROLES_VALIDOS.has(rol) ? rol : null,
    persona: p.get('persona') || null,
    proyecto: p.get('proyecto') || null,
    soloVencidos: p.get('vencidos') === '1',
  };
}

/** Lo contrario: los parámetros de la URL (null quita el parámetro). */
export function parametrosDesdeFiltros(f: FiltrosCompromisos): Record<string, string | null> {
  let estado: string | null;
  if (mismosEstados(f.estados, ABIERTOS)) estado = null;
  else if (!f.estados.length || f.estados.length === ESTATUS_ASIGNABLES.length) estado = TODOS;
  else estado = ESTATUS_ASIGNABLES.filter(e => f.estados.includes(e)).join(',');
  return {
    estado,
    rol: f.rol,
    persona: f.persona,
    proyecto: f.proyecto,
    vencidos: f.soloVencidos ? '1' : null,
  };
}

export function sonPorOmision(f: FiltrosCompromisos): boolean {
  return (
    mismosEstados(f.estados, ABIERTOS) && !f.rol && !f.persona && !f.proyecto && !f.soloVencidos
  );
}

/** Los estados que de verdad se piden (vacío = los cuatro). */
export function estadosEfectivos(f: FiltrosCompromisos): EstadoFiltro[] {
  return f.estados.length ? f.estados : [...ESTATUS_ASIGNABLES];
}

export function estadosCerradosPedidos(f: FiltrosCompromisos): EstadoFiltro[] {
  return estadosEfectivos(f).filter(e => CERRADOS.includes(e));
}

export function etiquetaEstados(f: FiltrosCompromisos): string {
  if (!f.estados.length || f.estados.length === ESTATUS_ASIGNABLES.length) return 'Todos';
  return ESTATUS_ASIGNABLES.filter(e => f.estados.includes(e)).map(etiquetaEstatus).join(', ');
}

/** Marca o desmarca un estado. Desmarcar el último deja "todos". */
export function alternarEstado(f: FiltrosCompromisos, estado: EstadoFiltro, marcado: boolean): FiltrosCompromisos {
  const actuales = f.estados.filter(e => e !== estado);
  return { ...f, estados: marcado ? ESTATUS_ASIGNABLES.filter(e => e === estado || actuales.includes(e)) : actuales };
}

/** Rol, persona y proyecto: lo que también respetan las tarjetas. */
export function coincideSinEstado(a: Actividad, f: FiltrosCompromisos): boolean {
  if (f.rol && a.responsable_rol !== f.rol) return false;
  if (f.persona === SIN_VALOR ? a.responsable_id !== null : f.persona && a.responsable_id !== f.persona) return false;
  if (f.proyecto === SIN_VALOR ? a.proyecto_id !== null : f.proyecto && a.proyecto_id !== f.proyecto) return false;
  return true;
}

/** Las abiertas que entran con todos los filtros. Las cerradas se piden a la base. */
export function filtrarAbiertas(abiertas: Actividad[], f: FiltrosCompromisos, hoy: string): Actividad[] {
  const estados = estadosEfectivos(f);
  return abiertas.filter(
    a =>
      (estados as string[]).includes(a.estatus) &&
      coincideSinEstado(a, f) &&
      (!f.soloVencidos || venceAntesDeHoy(a, hoy)),
  );
}

// ─── Tarjetas ──────────────────────────────────────────────────────────────

export interface ConteoTarjetas {
  abiertos: number;
  vencidos: number;
}

/** Abiertos y vencidos con rol, persona y proyecto (no con Estado ni "Solo vencidos"). */
export function contarTarjetas(abiertas: Actividad[], f: FiltrosCompromisos, hoy: string): ConteoTarjetas {
  const base = abiertas.filter(a => coincideSinEstado(a, f));
  return { abiertos: base.length, vencidos: base.filter(a => esVencida(a, hoy)).length };
}

export type Atajo = 'abiertos' | 'vencidos' | 'cumplidos';

/** Clic en una tarjeta: cambia Estado (y "Solo vencidos"); deja rol, persona y proyecto. */
export function aplicarAtajo(f: FiltrosCompromisos, atajo: Atajo): FiltrosCompromisos {
  switch (atajo) {
    case 'abiertos':
      return { ...f, estados: [...ABIERTOS], soloVencidos: false };
    case 'vencidos':
      return { ...f, estados: [...ABIERTOS], soloVencidos: true };
    case 'cumplidos':
      return { ...f, estados: ['cumplida'], soloVencidos: false };
  }
}

export function atajoActivo(f: FiltrosCompromisos): Atajo | null {
  if (mismosEstados(f.estados, ABIERTOS)) return f.soloVencidos ? 'vencidos' : 'abiertos';
  if (mismosEstados(f.estados, ['cumplida']) && !f.soloVencidos) return 'cumplidos';
  return null;
}

// ─── Opciones de Persona y Proyecto ────────────────────────────────────────

export interface Opcion {
  valor: string;
  etiqueta: string;
}

/** Solo personas y proyectos que aparecen en las actividades del CSA, en orden alfabético. */
export function opcionesDeFiltro(filas: FilaOpciones[]): { personas: Opcion[]; proyectos: Opcion[] } {
  const personas = new Map<string, string>();
  const proyectos = new Map<string, string>();
  for (const f of filas) {
    if (f.responsable_id && f.responsable && !personas.has(f.responsable_id)) {
      const org = f.responsable.organizacion;
      personas.set(f.responsable_id, org ? `${f.responsable.nombre} — ${org}` : f.responsable.nombre);
    }
    if (f.proyecto_id && !proyectos.has(f.proyecto_id)) {
      proyectos.set(f.proyecto_id, f.proyecto_nombre || 'Proyecto sin nombre');
    }
  }
  const ordenar = (m: Map<string, string>) =>
    [...m.entries()].map(([valor, etiqueta]) => ({ valor, etiqueta })).sort((a, b) => a.etiqueta.localeCompare(b.etiqueta));
  return { personas: ordenar(personas), proyectos: ordenar(proyectos) };
}

// ─── Textos de la fila ─────────────────────────────────────────────────────

const ETIQUETA_ORIGEN: Record<string, string> = {
  rutina: 'de la rutina',
  checklist: 'de checklist',
  junta: 'de junta',
  analisis: 'de análisis',
  manual: 'manual',
};

/** Segunda línea de la acción: de dónde salió. */
export function subtitulo(a: Actividad): string {
  const origen = ETIQUETA_ORIGEN[a.origen] ?? a.origen;
  return a.origen === 'checklist' && a.bloque ? `${origen} · bloque ${a.bloque}` : origen;
}

/** "Cliente · Proyecto", solo el cliente, solo el proyecto, o "—". */
export function clienteProyecto(a: Pick<Actividad, 'cliente_nombre' | 'proyecto_nombre'>): string {
  const partes = [a.cliente_nombre, a.proyecto_nombre].filter((x): x is string => !!x);
  return partes.length ? partes.join(' · ') : '—';
}

// ─── Cliente / proyecto en la edición ──────────────────────────────────────

export const UBICACION_NINGUNA = 'ninguno';
const PREFIJO_CLIENTE = 'c:';
const PREFIJO_PROYECTO = 'p:';

/** El valor del select para lo que la actividad tiene hoy. */
export function valorUbicacion(a: Pick<Actividad, 'proyecto_id' | 'cliente_nombre'>): string {
  if (a.proyecto_id) return PREFIJO_PROYECTO + a.proyecto_id;
  if (a.cliente_nombre) return PREFIJO_CLIENTE + a.cliente_nombre;
  return UBICACION_NINGUNA;
}

export interface GrupoUbicacion {
  cliente: string;
  opciones: Opcion[];
}

/**
 * Opciones agrupadas por cliente: "<Cliente> — todo el cliente" y sus proyectos.
 * Si lo que la actividad tiene hoy no está en la cartera, va aparte como
 * "(fuera de tu cartera)" para que guardar otros campos no lo borre.
 */
export function opcionesUbicacion(
  cartera: Cartera,
  a: Pick<Actividad, 'proyecto_id' | 'proyecto_nombre' | 'cliente_nombre'>,
): { grupos: GrupoUbicacion[]; fuera: Opcion | null } {
  const clientes = new Set(cartera.clientes);
  for (const p of cartera.proyectos) if (p.clienteNombre) clientes.add(p.clienteNombre);
  const grupos = [...clientes]
    .sort((x, y) => x.localeCompare(y))
    .map(cliente => ({
      cliente,
      opciones: [
        { valor: PREFIJO_CLIENTE + cliente, etiqueta: `${cliente} — todo el cliente` },
        ...cartera.proyectos
          .filter(p => p.clienteNombre === cliente)
          .map(p => ({ valor: PREFIJO_PROYECTO + p.proyectoId, etiqueta: p.proyectoNombre })),
      ],
    }));
  const sinCliente = cartera.proyectos.filter(p => !p.clienteNombre);
  if (sinCliente.length) {
    grupos.push({
      cliente: 'Sin cliente',
      opciones: sinCliente.map(p => ({ valor: PREFIJO_PROYECTO + p.proyectoId, etiqueta: p.proyectoNombre })),
    });
  }

  let fuera: Opcion | null = null;
  if (a.proyecto_id && !cartera.proyectos.some(p => p.proyectoId === a.proyecto_id)) {
    const nombre = clienteProyecto({ cliente_nombre: a.cliente_nombre, proyecto_nombre: a.proyecto_nombre ?? 'Proyecto' });
    fuera = { valor: PREFIJO_PROYECTO + a.proyecto_id, etiqueta: `${nombre} (fuera de tu cartera)` };
  } else if (!a.proyecto_id && a.cliente_nombre && !clientes.has(a.cliente_nombre)) {
    fuera = { valor: PREFIJO_CLIENTE + a.cliente_nombre, etiqueta: `${a.cliente_nombre} — todo el cliente (fuera de tu cartera)` };
  }
  return { grupos, fuera };
}

type ColumnasUbicacion = Pick<Actividad, 'cliente_nombre' | 'proyecto_id' | 'proyecto_nombre'>;

/** Las tres columnas, siempre juntas y consistentes. */
export function columnasDeUbicacion(valor: string, cartera: Cartera, actual: ColumnasUbicacion): ColumnasUbicacion {
  if (valor.startsWith(PREFIJO_PROYECTO)) {
    const id = valor.slice(PREFIJO_PROYECTO.length);
    const p = cartera.proyectos.find(x => x.proyectoId === id);
    if (p) return { cliente_nombre: p.clienteNombre, proyecto_id: p.proyectoId, proyecto_nombre: p.proyectoNombre };
    // Fuera de la cartera: se conserva tal cual.
    return { cliente_nombre: actual.cliente_nombre, proyecto_id: actual.proyecto_id, proyecto_nombre: actual.proyecto_nombre };
  }
  if (valor.startsWith(PREFIJO_CLIENTE)) {
    return { cliente_nombre: valor.slice(PREFIJO_CLIENTE.length), proyecto_id: null, proyecto_nombre: null };
  }
  return { cliente_nombre: null, proyecto_id: null, proyecto_nombre: null };
}

/**
 * Si la actividad salió de una instancia de un proyecto, su proyecto no se
 * cambia aquí. Una reunión agrupada (varios proyectos) no fija ninguno.
 */
export function proyectoDeRutina(a: Pick<Actividad, 'instancia'>): string | null {
  if (!a.instancia || esAgrupada(a.instancia)) return null;
  return a.instancia.proyecto_id ? (a.instancia.proyecto_nombre ?? 'su proyecto') : null;
}

// ─── Edición ───────────────────────────────────────────────────────────────

export interface FormCambios {
  estatus: string;
  vence: string;
  responsableRol: string;
  responsableId: string | null;
  evidenciaUrl: string;
  detalle: string;
  /** Valor del select "Cliente / proyecto". */
  ubicacion: string;
}

export function formDesde(a: Actividad): FormCambios {
  return {
    estatus: a.estatus,
    vence: a.vence ?? '',
    responsableRol: a.responsable_rol ?? '',
    responsableId: a.responsable_id,
    evidenciaUrl: a.evidencia_url ?? '',
    detalle: a.detalle ?? '',
    ubicacion: valorUbicacion(a),
  };
}

export function validarCambios(f: FormCambios): string | null {
  if (!(ESTATUS_ASIGNABLES as readonly string[]).includes(f.estatus)) return 'Elige un estado.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.vence)) return 'Elige la fecha compromiso.';
  if (!f.responsableRol) return 'Elige el rol del responsable.';
  if (f.evidenciaUrl.trim() && !esUrlValida(f.evidenciaUrl)) return 'La liga debe empezar con https://.';
  return null;
}

/** Solo lo que cambió; cliente y proyecto, si cambian, van los tres juntos. */
export function diferencias(original: Actividad, f: FormCambios, cartera: Cartera): CambiosActividad {
  const cambios: CambiosActividad = {};
  if (f.estatus !== original.estatus) cambios.estatus = f.estatus;
  if (f.vence !== (original.vence ?? '')) cambios.vence = f.vence;
  if (f.responsableRol !== (original.responsable_rol ?? '')) cambios.responsable_rol = f.responsableRol;
  if (f.responsableId !== original.responsable_id) cambios.responsable_id = f.responsableId;
  const evidencia = textoONulo(f.evidenciaUrl);
  if (evidencia !== original.evidencia_url) cambios.evidencia_url = evidencia;
  const detalle = textoONulo(f.detalle);
  if (detalle !== original.detalle) cambios.detalle = detalle;
  if (!proyectoDeRutina(original) && f.ubicacion !== valorUbicacion(original)) {
    Object.assign(cambios, columnasDeUbicacion(f.ubicacion, cartera, original));
  }
  return cambios;
}
