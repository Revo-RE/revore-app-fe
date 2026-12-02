// Lógica pura del panel "Propuestas de Claude". Sin Angular ni Supabase.
import type { CambiosPropuesta, DuenoPropuestas, Propuesta } from '../../datos/propuestas.repo';
import type { PerfilConsola } from '../../nucleo/tipos';
import { esDueno } from '../../nucleo/csa';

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
import type { CatalogoRutina, InstanciaRutina, ProyectoDelCsa } from '../../datos/rutina.repo';
import { textoONulo } from '../../nucleo/formularios';
import { etiquetaRol } from '../../compartido/form-actividad/actividad.logica';
import { unidadDe } from '../rutina/rutina.logica';

// ─── Agrupar por nota ──────────────────────────────────────────────────────

export interface GrupoNota {
  documentoId: string;
  documentoUrl: string;
  documentoTitulo: string;
  reunionFecha: string | null;
  /** La propuesta de evidencia pendiente de esta nota, si hay. */
  evidencia: Propuesta | null;
  actividades: Propuesta[];
}

/** Agrupa por `documento_id`; la reunión más reciente primero (sin fecha al final). */
export function agruparPorNota(pendientes: Propuesta[]): GrupoNota[] {
  const grupos = new Map<string, GrupoNota>();
  for (const p of pendientes) {
    let g = grupos.get(p.documento_id);
    if (!g) {
      g = {
        documentoId: p.documento_id,
        documentoUrl: p.documento_url,
        documentoTitulo: p.documento_titulo || 'Nota sin título',
        reunionFecha: p.reunion_fecha,
        evidencia: null,
        actividades: [],
      };
      grupos.set(p.documento_id, g);
    }
    if (p.tipo === 'evidencia') g.evidencia ??= p;
    else g.actividades.push(p);
  }
  for (const g of grupos.values()) g.actividades.sort((a, b) => a.creado_en.localeCompare(b.creado_en));
  return [...grupos.values()].sort((a, b) => {
    if (a.reunionFecha && b.reunionFecha) return b.reunionFecha.localeCompare(a.reunionFecha);
    if (a.reunionFecha) return -1;
    if (b.reunionFecha) return 1;
    return a.documentoTitulo.localeCompare(b.documentoTitulo);
  });
}

// ─── Lo que Claude marcó para revisar ──────────────────────────────────────

export interface Banderas {
  rol: boolean;
  fecha: boolean;
  cartera: boolean;
}

/** Claude deja avisos en `detalle`: "Rol supuesto", "Fecha sugerida", "fuera de la cartera". */
export function banderas(detalle: string | null): Banderas {
  const t = (detalle ?? '').toLowerCase();
  return {
    rol: t.includes('rol supuesto'),
    fecha: t.includes('fecha sugerida'),
    cartera: t.includes('fuera de la cartera'),
  };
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
  return `${nombre} · ${unidad}${otraSemana}`;
}

/** Para "Evidencia de…": instancias de la semana en curso, pendientes y sin evidencia. */
export function instanciasParaEvidencia(instancias: InstanciaRutina[]): InstanciaRutina[] {
  return instancias.filter(i => i.estatus === 'pendiente' && !i.evidencia_url);
}

export interface Cartera {
  proyectos: ProyectoDelCsa[];
  clientes: string[];
}

/** Clientes y proyectos del CSA según sus filas de rutina (la base valida lo mismo). */
export function carteraDe(instancias: InstanciaRutina[]): Cartera {
  const proyectos = new Map<string, ProyectoDelCsa>();
  const clientes = new Set<string>();
  for (const i of instancias) {
    if (i.cliente_nombre) clientes.add(i.cliente_nombre);
    if (i.proyecto_id && i.proyecto_nombre && !proyectos.has(i.proyecto_id)) {
      proyectos.set(i.proyecto_id, {
        proyectoId: i.proyecto_id,
        proyectoNombre: i.proyecto_nombre,
        clienteNombre: i.cliente_nombre,
      });
    }
  }
  return {
    proyectos: [...proyectos.values()].sort((a, b) => a.proyectoNombre.localeCompare(b.proyectoNombre)),
    clientes: [...clientes].sort((a, b) => a.localeCompare(b)),
  };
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

/** Al aceptar se crea la actividad: hacen falta los cuatro elementos. */
export function validarParaAceptar(f: FormPropuesta): string | null {
  if (!f.titulo.trim()) return 'Falta la acción.';
  if (!f.responsableRol) return 'Elige el rol del responsable.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.vence)) return 'Elige la fecha compromiso.';
  if (!f.metricaExito.trim()) return 'Falta la métrica de éxito.';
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
