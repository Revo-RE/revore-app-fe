// Lógica pura del panel "Propuestas de Claude". Sin Angular ni Supabase.
import type { CambiosPropuesta, DuenoPropuestas, Propuesta } from '../../datos/propuestas.repo';
import type { CatalogoRutina, InstanciaRutina } from '../../datos/rutina.repo';
import type { PerfilConsola } from '../../nucleo/tipos';
import type { Cartera } from '../../nucleo/cartera';
import { esDueno } from '../../nucleo/csa';
import { textoONulo } from '../../nucleo/formularios';
import { etiquetaRol } from '../../compartido/form-actividad/actividad.logica';
import { nombreDeFila, unidadDe } from '../rutina/rutina.logica';

export { carteraDe, idsPorNombrar, type Cartera } from '../../nucleo/cartera';

/**
 * Filtro de lectura: el CSA dueño ve solo lo suyo por `usuario_id` (la base le
 * deja leer las de otros CSAs); el director, las del CSA elegido por nombre.
 */
export function filtroDePropuestas(perfil: PerfilConsola | null, csaNombre: string | null): DuenoPropuestas | null {
  if (!perfil || !csaNombre) return null;
  if (esDueno(perfil, csaNombre)) return { usuarioId: perfil.id };
  if (perfil.rol === 'director') return { csaNombre };
  return null;
}

// ─── Agrupar por nota (o por conversación, si todavía no hay nota) ─────────

/** Compromiso que el CSA le dictó a Claude en una junta en vivo. */
export function esDeConversacion(p: Pick<Propuesta, 'origen'>): boolean {
  return p.origen === 'conversacion';
}

export interface GrupoNota {
  /** `documento_id`; sin nota, el contexto y la fecha de la conversación. */
  clave: string;
  /** null: acordado en conversación y todavía sin nota de reunión. */
  documentoId: string | null;
  documentoUrl: string | null;
  documentoTitulo: string;
  /** Sin nota: dónde y cuándo se acordó (de `contexto`). */
  contexto: string | null;
  reunionFecha: string | null;
  /** La propuesta de evidencia pendiente de esta nota, si hay. */
  evidencia: Propuesta | null;
  actividades: Propuesta[];
  /** Sus compromisos traen "Interno Revo": es una junta interna. */
  interna: boolean;
}

/** Con nota, `documento_id`; sin nota (acordado en vivo), `contexto` + `reunion_fecha`. */
export function claveDeGrupo(p: Pick<Propuesta, 'documento_id' | 'contexto' | 'reunion_fecha'>): string {
  return p.documento_id ? `nota:${p.documento_id}` : `conversacion:${p.contexto?.trim() ?? ''}|${p.reunion_fecha ?? ''}`;
}

/**
 * Agrupa por nota; lo acordado en conversación que todavía no tiene nota, por
 * contexto y fecha. Al vincular la nota, esas propuestas pasan al grupo de la
 * nota. La reunión más reciente primero (sin fecha al final).
 */
export function agruparPorNota(pendientes: Propuesta[]): GrupoNota[] {
  const grupos = new Map<string, GrupoNota>();
  for (const p of pendientes) {
    const clave = claveDeGrupo(p);
    let g = grupos.get(clave);
    if (!g) {
      g = {
        clave,
        documentoId: p.documento_id,
        documentoUrl: p.documento_url,
        documentoTitulo: p.documento_id ? p.documento_titulo || 'Nota sin título' : 'Acordado en conversación',
        contexto: p.documento_id ? null : p.contexto?.trim() || null,
        reunionFecha: p.reunion_fecha,
        evidencia: null,
        actividades: [],
        interna: false,
      };
      grupos.set(clave, g);
    }
    // Lo que falte en la primera propuesta, de las demás de la misma nota.
    if (g.documentoId) {
      g.documentoUrl ??= p.documento_url;
      if (g.documentoTitulo === 'Nota sin título' && p.documento_titulo) g.documentoTitulo = p.documento_titulo;
    }
    g.reunionFecha ??= p.reunion_fecha;
    if (p.tipo === 'evidencia') g.evidencia ??= p;
    else {
      g.actividades.push(p);
      if (esInterna(p)) g.interna = true;
    }
  }
  for (const g of grupos.values()) g.actividades.sort((a, b) => a.creado_en.localeCompare(b.creado_en));
  const nombre = (g: GrupoNota) => g.contexto ?? g.documentoTitulo;
  return [...grupos.values()].sort((a, b) => {
    if (a.reunionFecha && b.reunionFecha && a.reunionFecha !== b.reunionFecha) return b.reunionFecha.localeCompare(a.reunionFecha);
    if (a.reunionFecha && !b.reunionFecha) return -1;
    if (b.reunionFecha && !a.reunionFecha) return 1;
    return nombre(a).localeCompare(nombre(b));
  });
}

// ─── Notas de Claude (flags) ───────────────────────────────────────────────

function sinAcentos(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

function tieneFlag(flags: readonly string[] | null, inicio: string): boolean {
  const buscado = sinAcentos(inicio);
  return (flags ?? []).some(f => sinAcentos(f).startsWith(buscado));
}

export type TipoFlag = 'neutral' | 'atencion' | 'escala';

const FLAGS_DE_ATENCION = ['dueno por definir', 'posible duplicado de', 'cliente sugerido', 'proyecto fuera de cartera'];

/**
 * Cómo se muestra cada nota de Claude: neutral (contexto), atención (pide una
 * decisión) o escala (como los escalamientos; nunca naranja).
 */
export function tipoDeFlag(flag: string): TipoFlag {
  const f = sinAcentos(flag);
  if (f.startsWith('escala al director')) return 'escala';
  if (FLAGS_DE_ATENCION.some(a => f.startsWith(a))) return 'atencion';
  return 'neutral';
}

export interface Banderas {
  rol: boolean;
  fecha: boolean;
  metrica: boolean;
  cartera: boolean;
  /** "Dueño por definir": la nota nombra a varios o a nadie; el CSA elige. */
  dueno: boolean;
}

/**
 * Qué campos resaltar. Sale de `flags`; en propuestas viejas, Claude dejaba los
 * avisos en `detalle` ("Rol supuesto", "Fecha sugerida", "fuera de la cartera").
 */
export function banderas(flags: readonly string[] | null, detalle: string | null): Banderas {
  const t = (detalle ?? '').toLowerCase();
  return {
    rol: tieneFlag(flags, 'Rol supuesto') || t.includes('rol supuesto'),
    fecha: tieneFlag(flags, 'Fecha inferida') || t.includes('fecha sugerida'),
    metrica: tieneFlag(flags, 'Métrica propuesta por Claude'),
    cartera: tieneFlag(flags, 'Proyecto fuera de cartera') || t.includes('fuera de la cartera'),
    dueno: tieneFlag(flags, 'Dueño por definir'),
  };
}

/** Compromiso de una junta interna de Revo: sin cliente, se acepta suelto. */
export function esInterna(p: Pick<Propuesta, 'flags'>): boolean {
  return tieneFlag(p.flags, 'Interno Revo');
}

// ─── Instancias y cartera ──────────────────────────────────────────────────

export interface OpcionInstancia {
  id: string;
  etiqueta: string;
}

/** Ej. 'Apertura Semanal · Portafolio', 'Junta con el cliente · Altiva'. */
export function etiquetaInstancia(instancia: InstanciaRutina, catalogo: CatalogoRutina[], semanaActual: string | null): string {
  const nombre = catalogo.find(c => c.id === instancia.catalogo_id)?.nombre ?? 'Instancia';
  const unidad = unidadDe(instancia).titulo;
  const otraSemana = semanaActual && instancia.semana !== semanaActual ? ` (${instancia.semana})` : '';
  return `${nombreDeFila(nombre, instancia.ocurrencia)} · ${unidad}${otraSemana}`;
}

/** Para "Evidencia de…": instancias de la semana en curso, pendientes y sin evidencia. */
export function instanciasParaEvidencia(instancias: InstanciaRutina[]): InstanciaRutina[] {
  return instancias.filter(i => i.estatus === 'pendiente' && !i.evidencia_url);
}

// ─── Formulario de una actividad propuesta ─────────────────────────────────

/** Todo en texto; '' significa vacío (null en la base). */
export interface FormPropuesta {
  titulo: string;
  responsableRol: string;
  responsableNombre: string;
  vence: string;
  metricaExito: string;
  detalle: string;
  proyectoId: string;
  clienteNombre: string;
  instanciaId: string;
}

export function formDePropuesta(p: Propuesta): FormPropuesta {
  return {
    titulo: p.titulo ?? '',
    responsableRol: p.responsable_rol ?? '',
    responsableNombre: p.responsable_nombre ?? '',
    vence: p.vence ?? '',
    metricaExito: p.metrica_exito ?? '',
    detalle: p.detalle ?? '',
    proyectoId: p.proyecto_id ?? '',
    clienteNombre: p.cliente_nombre ?? '',
    instanciaId: p.instancia_id ?? '',
  };
}

/**
 * Solo las claves que cambiaron. Con proyecto elegido, el cliente es el del
 * proyecto; sin proyecto, el cliente elegido (o ninguno).
 */
export function cambiosDePropuesta(p: Propuesta, f: FormPropuesta, cartera: Cartera): CambiosPropuesta {
  const cambios: CambiosPropuesta = {};
  const comparar = (clave: keyof CambiosPropuesta, nuevo: string | null, actual: string | null) => {
    if (nuevo !== actual) cambios[clave] = nuevo;
  };
  comparar('titulo', textoONulo(f.titulo), p.titulo);
  comparar('responsable_rol', textoONulo(f.responsableRol), p.responsable_rol);
  comparar('responsable_nombre', textoONulo(f.responsableNombre), p.responsable_nombre);
  comparar('vence', textoONulo(f.vence), p.vence);
  comparar('metrica_exito', textoONulo(f.metricaExito), p.metrica_exito);
  comparar('detalle', textoONulo(f.detalle), p.detalle);
  const proyectoId = textoONulo(f.proyectoId);
  const proyecto = proyectoId ? cartera.proyectos.find(x => x.proyectoId === proyectoId) : undefined;
  const cliente = proyectoId ? (proyecto?.clienteNombre ?? p.cliente_nombre) : textoONulo(f.clienteNombre);
  comparar('proyecto_id', proyectoId, p.proyecto_id);
  comparar('cliente_nombre', cliente, p.cliente_nombre);
  comparar('instancia_id', textoONulo(f.instanciaId), p.instancia_id);
  return cambios;
}

export const AVISO_INCOMPLETA = 'Completa responsable, fecha y métrica para aceptar.';

/** Lo que falta para poder aceptar (Claude ya no inventa fechas ni métricas). */
export function faltantes(f: FormPropuesta): { rol: boolean; vence: boolean; metrica: boolean } {
  return { rol: !f.responsableRol, vence: !f.vence, metrica: !f.metricaExito.trim() };
}

export function estaCompleta(f: FormPropuesta): boolean {
  const falta = faltantes(f);
  return !!f.titulo.trim() && !falta.rol && !falta.vence && !falta.metrica;
}

/** Al aceptar se crea la actividad: hacen falta los cuatro elementos (la base también lo exige). */
export function validarParaAceptar(f: FormPropuesta): string | null {
  if (!f.titulo.trim()) return 'Falta la acción.';
  const falta = faltantes(f);
  if (falta.rol || falta.vence || falta.metrica) return AVISO_INCOMPLETA;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.vence)) return 'La fecha no es válida.';
  return null;
}

/** Al guardar solo se revisa el formato de la fecha (el resto puede quedar a medias). */
export function validarParaGuardar(f: FormPropuesta): string | null {
  if (f.vence && !/^\d{4}-\d{2}-\d{2}$/.test(f.vence)) return 'La fecha no es válida.';
  return null;
}

// ─── Lo que propuso Claude ─────────────────────────────────────────────────

const ETIQUETAS_ORIGINAL: Record<string, string> = {
  titulo: 'Acción',
  responsable_rol: 'Rol del responsable',
  responsable_nombre: 'Persona',
  vence: 'Vence',
  metrica_exito: 'Métrica de éxito',
  detalle: 'Detalle',
  proyecto_id: 'Proyecto',
  cliente_nombre: 'Cliente',
  instancia_id: 'Instancia de la rutina',
};

/** `original` (jsonb) como lista legible. Los ids se traducen con las funciones que se pasan. */
export function camposOriginal(
  original: unknown,
  nombreProyecto: (id: string) => string,
  nombreInstancia: (id: string) => string,
): { etiqueta: string; valor: string }[] {
  if (!original || typeof original !== 'object' || Array.isArray(original)) return [];
  const campos: { etiqueta: string; valor: string }[] = [];
  for (const [clave, etiqueta] of Object.entries(ETIQUETAS_ORIGINAL)) {
    if (!(clave in original)) continue;
    const valor = (original as Record<string, unknown>)[clave];
    let texto = valor === null || valor === undefined || valor === '' ? '—' : String(valor);
    if (texto !== '—' && clave === 'proyecto_id') texto = nombreProyecto(texto);
    if (texto !== '—' && clave === 'instancia_id') texto = nombreInstancia(texto);
    if (texto !== '—' && clave === 'responsable_rol') texto = etiquetaRol(texto);
    if (clave === 'instancia_id' && texto === '—') texto = 'Compromiso suelto (sin rutina)';
    campos.push({ etiqueta, valor: texto });
  }
  return campos;
}
