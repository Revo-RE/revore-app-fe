// Lógica pura de la configuración de la rutina: sin Angular ni Supabase, para probarla aparte.
import type { FilaDirectorio } from '../../datos/usuarios.repo';
import type { ElementoCatalogo, FilaPlan, ReglaConfig, ReunionConfig } from '../../datos/configuracion.repo';
import type { AsignacionCsa, CambioCatalogo } from '../../datos/catalogo.repo';
import { CSA_PRUEBA } from '../../nucleo/tipos';
import { compararSemanas, desplazarSemana, etiquetaFecha, etiquetaFechaHora, fechaEnMexico } from '../../nucleo/semana';

// ─── CSAs y semanas ────────────────────────────────────────────────────────

export interface CsaConfigurable {
  id: string;
  csaNombre: string;
}

/** Por nombre, PRUEBA al final. */
function ordenCsa(a: CsaConfigurable, b: CsaConfigurable): number {
  return Number(a.csaNombre === CSA_PRUEBA) - Number(b.csaNombre === CSA_PRUEBA) || a.csaNombre.localeCompare(b.csaNombre);
}

/** CSAs activos del directorio, por nombre; PRUEBA al final. */
export function csasConfigurables(directorio: FilaDirectorio[]): CsaConfigurable[] {
  return directorio
    .filter(u => u.rol === 'csa' && u.activo && !!u.csa_nombre)
    .map(u => ({ id: u.id, csaNombre: u.csa_nombre as string }))
    .sort(ordenCsa);
}

/** El CSA pedido en `?csa=`; si no existe, el primero que no sea PRUEBA. */
export function csaElegido(csas: CsaConfigurable[], pedido: string | null): CsaConfigurable | null {
  return csas.find(c => c.csaNombre === pedido) ?? csas.find(c => c.csaNombre !== CSA_PRUEBA) ?? csas[0] ?? null;
}

/** "Vista previa de": la próxima semana (desde la que aplican los cambios) y las 3 siguientes. */
export function semanasDeVistaPrevia(semanaActual: string): string[] {
  return [1, 2, 3, 4].map(n => desplazarSemana(semanaActual, n));
}

/** '2026-S50' → 'S50'. */
export function semanaCorta(semana: string): string {
  return semana.slice(5);
}

/** Filas que el sistema generaría esa semana. */
export function filasQueSeGeneran(plan: FilaPlan[]): number {
  return plan.filter(f => f.se_genera).length;
}

/** Ej. 'S50 · 32 filas'. Sin plan cargado, solo la semana. */
export function etiquetaChip(semana: string, plan: FilaPlan[] | undefined): string {
  if (!plan) return semanaCorta(semana);
  const n = filasQueSeGeneran(plan);
  return `${semanaCorta(semana)} · ${n} ${n === 1 ? 'fila' : 'filas'}`;
}

// ─── Cadencias ─────────────────────────────────────────────────────────────

export const ESTANDAR = 'estandar';
export type Cadencia = 'semanal' | 'quincenal' | 'mensual' | 'no_se_genera';

export interface Opcion {
  valor: string;
  etiqueta: string;
}

function normalizar(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** La cadencia del catálogo depende del contrato de cada cliente (p. ej. Delivery C-level). */
export function esSegunContrato(cadenciaCatalogo: string | null): boolean {
  return normalizar(cadenciaCatalogo).includes('contrato');
}

export function esPorEvento(cadenciaCatalogo: string | null): boolean {
  return normalizar(cadenciaCatalogo).replace(/[\s-]+/g, '_') === 'por_evento';
}

/** Nombre legible de una cadencia (del catálogo o de una regla). */
export function etiquetaCadencia(cadencia: string | null): string {
  const c = normalizar(cadencia);
  if (!c) return '—';
  if (c.includes('contrato')) return 'Según contrato';
  switch (c.replace(/[\s-]+/g, '_')) {
    case 'diaria':
      return 'Diaria (L–V)';
    case 'semanal':
      return 'Semanal';
    case 'quincenal':
      return 'Cada 2 semanas';
    case 'mensual':
      return 'Mensual';
    case 'no_se_genera':
      return 'No se genera';
    case 'por_evento':
      return 'Por disparador';
  }
  const texto = (cadencia ?? '').replace(/_/g, ' ').trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const NO_SE_GENERA: Opcion = { valor: 'no_se_genera', etiqueta: 'No se genera' };

/**
 * Opciones del select de cadencia (elementos por cliente y por CSA).
 * "Estándar" guarda []; las demás, [{ cadencia }].
 * `cadenciaEstandar`: lo que hoy sale del estándar (en "según contrato", la del cliente).
 */
export function opcionesCadencia(cadenciaCatalogo: string, cadenciaEstandar: string | null = null): Opcion[] {
  const c = normalizar(cadenciaCatalogo);
  if (c === 'diaria') return [{ valor: ESTANDAR, etiqueta: 'L–V (estándar)' }, NO_SE_GENERA];
  if (c === 'mensual') return [{ valor: ESTANDAR, etiqueta: 'Mensual (estándar)' }, NO_SE_GENERA];
  const estandar =
    esSegunContrato(cadenciaCatalogo) && cadenciaEstandar
      ? `Según contrato: ${etiquetaCadencia(cadenciaEstandar).toLowerCase()}`
      : etiquetaCadencia(cadenciaCatalogo);
  return [
    { valor: ESTANDAR, etiqueta: `Estándar (${estandar})` },
    { valor: 'semanal', etiqueta: 'Semanal' },
    { valor: 'quincenal', etiqueta: 'Cada 2 semanas' },
    { valor: 'mensual', etiqueta: 'Mensual (1.ª semana del mes)' },
    NO_SE_GENERA,
  ];
}

/** Valor actual del select: "Estándar" o la cadencia de la regla. */
export function valorCadencia(f: Pick<FilaPlan, 'origen' | 'cadencia'>): string {
  return f.origen === 'configurado' && f.cadencia ? f.cadencia : ESTANDAR;
}

/** Opciones para una fila del plan; si la regla vigente no está entre ellas (p. ej. la cargó un script), se agrega. */
export function opcionesDeFila(f: Pick<FilaPlan, 'origen' | 'cadencia' | 'cadencia_catalogo'>): Opcion[] {
  const opciones = opcionesCadencia(f.cadencia_catalogo, f.origen === 'configurado' ? null : f.cadencia);
  const actual = valorCadencia(f);
  if (!opciones.some(o => o.valor === actual)) {
    opciones.splice(1, 0, { valor: actual, etiqueta: `${etiquetaCadencia(actual)} (ajustada)` });
  }
  return opciones;
}

export function etiquetaOpcion(opciones: Opcion[], valor: string): string {
  return opciones.find(o => o.valor === valor)?.etiqueta ?? etiquetaCadencia(valor);
}

/** `p_reuniones` de un select de cadencia. */
export function reunionesDeCadencia(valor: string): ReunionConfig[] {
  return valor === ESTANDAR ? [] : [{ cadencia: valor }];
}

/** Por qué una fila del plan no se genera esa semana. */
export function motivoNoSeGenera(f: Pick<FilaPlan, 'cadencia' | 'cadencia_catalogo' | 'semana'>): string {
  const c = normalizar(f.cadencia);
  if (c === 'no_se_genera') return 'No se genera';
  if (c === 'quincenal') return `Cada 2 semanas: no toca en ${semanaCorta(f.semana)}`;
  if (c === 'mensual') return 'Mensual: solo la primera semana del mes';
  if (esSegunContrato(f.cadencia_catalogo)) return `Según contrato (${f.cadencia || 'sin dato'}): no se genera`;
  return 'No se genera esta semana';
}

/** Fecha (hora del centro de México) de un instante, ej. '3 dic 2026'. */
function fechaCorta(iso: string): string {
  const instante = new Date(iso);
  return isNaN(instante.getTime()) ? '' : etiquetaFecha(fechaEnMexico(instante));
}

/** Chip de origen: "Estándar" o "Ajustado por … · fecha". */
export function etiquetaOrigen(f: Pick<FilaPlan, 'origen' | 'configurado_por' | 'configurado_en'>): string {
  if (f.origen !== 'configurado') return 'Estándar';
  const fecha = f.configurado_en ? ` · ${fechaCorta(f.configurado_en)}` : '';
  return `Ajustado por ${f.configurado_por || 'un director'}${fecha}`;
}

export function tooltipOrigen(f: Pick<FilaPlan, 'origen' | 'motivo'>): string | null {
  if (f.origen !== 'configurado') return null;
  return f.motivo?.trim() || 'Sin motivo registrado';
}

// ─── Tarjetas ──────────────────────────────────────────────────────────────

export interface BloqueCliente {
  desarrolladorId: string | null;
  clienteNombre: string;
  reuniones: FilaPlan[];
}

export interface Tarjeta {
  catalogoId: string;
  nombre: string;
  orden: number;
  unidad: string;
  cadenciaCatalogo: string;
  diaSugerido: string | null;
  /** Elementos por CSA y por cliente: una línea por fila. */
  lineas: FilaPlan[];
  /** Elementos por proyecto: un bloque por cliente. */
  bloques: BloqueCliente[];
}

const texto = (v: string | null) => v ?? '';

/** Una tarjeta por elemento del catálogo, en `orden`. */
export function armarTarjetas(plan: FilaPlan[]): Tarjeta[] {
  const porElemento = new Map<string, FilaPlan[]>();
  for (const f of plan) porElemento.set(f.catalogo_id, [...(porElemento.get(f.catalogo_id) ?? []), f]);

  return [...porElemento.values()]
    .map(filas => {
      const f0 = filas[0];
      const tarjeta: Tarjeta = {
        catalogoId: f0.catalogo_id,
        nombre: f0.nombre,
        orden: f0.orden,
        unidad: f0.unidad,
        cadenciaCatalogo: f0.cadencia_catalogo,
        diaSugerido: f0.dia_sugerido,
        lineas: [],
        bloques: [],
      };
      if (f0.unidad !== 'proyecto') {
        tarjeta.lineas = [...filas].sort((a, b) => texto(a.cliente_nombre).localeCompare(texto(b.cliente_nombre)));
        return tarjeta;
      }
      const porCliente = new Map<string, BloqueCliente>();
      for (const f of filas) {
        const clave = f.desarrollador_id ?? `cliente:${texto(f.cliente_nombre)}`;
        const bloque = porCliente.get(clave) ?? {
          desarrolladorId: f.desarrollador_id,
          clienteNombre: f.cliente_nombre ?? 'Sin cliente',
          reuniones: [],
        };
        bloque.reuniones.push(f);
        porCliente.set(clave, bloque);
      }
      tarjeta.bloques = [...porCliente.values()]
        .map(b => ({
          ...b,
          reuniones: b.reuniones.sort((x, y) => texto(x.etiqueta).localeCompare(texto(y.etiqueta))),
        }))
        .sort((a, b) => a.clienteNombre.localeCompare(b.clienteNombre));
      return tarjeta;
    })
    .sort((a, b) => a.orden - b.orden);
}

/**
 * Los demás elementos por proyecto del plan, para "Aplicar también a". Solo los
 * activos del catálogo (`activos`; vacío = el catálogo no cargó y no se filtra).
 */
export function otrosElementosPorProyecto(
  tarjetas: Tarjeta[],
  catalogoId: string,
  activos: ReadonlySet<string> = new Set(),
): { catalogoId: string; nombre: string }[] {
  return tarjetas
    .filter(t => t.unidad === 'proyecto' && t.catalogoId !== catalogoId && (!activos.size || activos.has(t.catalogoId)))
    .map(t => ({ catalogoId: t.catalogoId, nombre: t.nombre }));
}

// ─── Diálogo "Ajustar reuniones" ───────────────────────────────────────────

export type ModoReuniones = 'estandar' | 'cliente' | 'personalizada';

export interface ReunionBorrador {
  proyectoIds: string[];
  etiqueta: string;
  cadencia: string;
}

export interface BorradorReuniones {
  modo: ModoReuniones;
  /** Cadencia de "Una sola reunión para todo el cliente". */
  cadenciaCliente: string;
  reuniones: ReunionBorrador[];
  /** Proyectos sin reunión: se guardan como una reunión más con `no_se_genera`. */
  sinReunion: string[];
}

export interface ProyectoDeCliente {
  id: string;
  nombre: string;
}

/** Cadencias de una reunión del armador (el "no se genera" va con la caja "Sin reunión"). */
export function cadenciasDeReunion(cadenciaCatalogo: string): Opcion[] {
  const c = normalizar(cadenciaCatalogo);
  if (c === 'diaria') return [{ valor: 'semanal', etiqueta: 'L–V' }];
  if (c === 'mensual') return [{ valor: 'mensual', etiqueta: 'Mensual (1.ª semana del mes)' }];
  return [
    { valor: 'semanal', etiqueta: 'Semanal' },
    { valor: 'quincenal', etiqueta: 'Cada 2 semanas' },
    { valor: 'mensual', etiqueta: 'Mensual (1.ª semana del mes)' },
  ];
}

/** Cadencias de "Una sola reunión para todo el cliente": las de una reunión, más "No se genera". */
export function cadenciasDeCliente(cadenciaCatalogo: string): Opcion[] {
  return [...cadenciasDeReunion(cadenciaCatalogo), NO_SE_GENERA];
}

/** La cadencia con la que arranca una reunión nueva: la del catálogo, si se puede. */
export function cadenciaInicial(cadenciaCatalogo: string): string {
  const opciones = cadenciasDeReunion(cadenciaCatalogo);
  return opciones.find(o => o.valor === normalizar(cadenciaCatalogo))?.valor ?? opciones[0].valor;
}

export function reunionVacia(cadenciaCatalogo: string): ReunionBorrador {
  return { proyectoIds: [], etiqueta: '', cadencia: cadenciaInicial(cadenciaCatalogo) };
}

/** Precarga el diálogo con las reglas vigentes de (CSA, elemento, cliente). */
export function borradorDesdeReglas(
  reglas: Pick<ReglaConfig, 'proyecto_ids' | 'etiqueta' | 'cadencia' | 'creado_en'>[],
  cadenciaCatalogo: string,
): BorradorReuniones {
  const base: BorradorReuniones = {
    modo: 'estandar',
    cadenciaCliente: cadenciaInicial(cadenciaCatalogo),
    reuniones: [],
    sinReunion: [],
  };
  if (!reglas.length) return base;
  const todoElCliente = reglas.find(r => !r.proyecto_ids);
  if (todoElCliente) return { ...base, modo: 'cliente', cadenciaCliente: todoElCliente.cadencia };
  const ordenadas = [...reglas].sort((a, b) => a.creado_en.localeCompare(b.creado_en));
  return {
    ...base,
    modo: 'personalizada',
    reuniones: ordenadas
      .filter(r => r.cadencia !== 'no_se_genera')
      .map(r => ({ proyectoIds: [...(r.proyecto_ids ?? [])], etiqueta: r.etiqueta ?? '', cadencia: r.cadencia })),
    sinReunion: ordenadas.filter(r => r.cadencia === 'no_se_genera').flatMap(r => r.proyecto_ids ?? []),
  };
}

/** Proyectos ya usados fuera de la reunión `indice` (-1 = la caja "Sin reunión"). */
export function usadosFueraDe(b: BorradorReuniones, indice: number): Set<string> {
  const usados = new Set<string>();
  b.reuniones.forEach((r, i) => {
    if (i !== indice) for (const id of r.proyectoIds) usados.add(id);
  });
  if (indice !== -1) for (const id of b.sinReunion) usados.add(id);
  return usados;
}

/** "Siguen con su reunión propia": los proyectos que no están en ninguna reunión ni en "Sin reunión". */
export function siguenConSuReunion(b: BorradorReuniones, proyectos: ProyectoDeCliente[]): ProyectoDeCliente[] {
  const usados = new Set([...b.reuniones.flatMap(r => r.proyectoIds), ...b.sinReunion]);
  return proyectos.filter(p => !usados.has(p.id));
}

/** Nombre automático de una reunión: un proyecto → su nombre; todos → el cliente; si no, "A + B". */
export function nombreAutomatico(ids: string[], proyectos: ProyectoDeCliente[], clienteNombre: string): string {
  if (!ids.length) return '';
  const elegidos = proyectos.filter(p => ids.includes(p.id));
  if (elegidos.length === 1) return elegidos[0].nombre;
  if (proyectos.length > 1 && proyectos.every(p => ids.includes(p.id))) return clienteNombre;
  return elegidos
    .map(p => p.nombre)
    .sort((a, b) => a.localeCompare(b))
    .join(' + ');
}

/** Valida lo que el formulario puede saber; la base revisa lo demás. */
export function validarBorrador(b: BorradorReuniones): string | null {
  if (b.modo !== 'personalizada') return null;
  const vacia = b.reuniones.findIndex(r => !r.proyectoIds.length);
  if (vacia >= 0) return `La reunión ${vacia + 1} no tiene proyectos: elige al menos uno o quítala.`;
  if (!b.reuniones.length && !b.sinReunion.length) {
    return 'Agrega al menos una reunión con proyectos, o elige otra opción.';
  }
  const vistos = new Set<string>();
  for (const id of [...b.reuniones.flatMap(r => r.proyectoIds), ...b.sinReunion]) {
    if (vistos.has(id)) return 'Un proyecto no puede estar en dos reuniones.';
    vistos.add(id);
  }
  return null;
}

/** `p_reuniones` del diálogo. Los ids van en el orden de la cartera. */
export function reunionesDesdeBorrador(b: BorradorReuniones, proyectos: ProyectoDeCliente[]): ReunionConfig[] {
  if (b.modo === 'estandar') return [];
  if (b.modo === 'cliente') return [{ proyecto_ids: null, cadencia: b.cadenciaCliente }];
  const enOrden = (ids: string[]) => {
    const pedidos = new Set(ids);
    const conocidos = proyectos.filter(p => pedidos.has(p.id)).map(p => p.id);
    return [...conocidos, ...ids.filter(id => !conocidos.includes(id))];
  };
  const reuniones: ReunionConfig[] = b.reuniones.map(r => {
    const etiqueta = r.etiqueta.trim();
    return { proyecto_ids: enOrden(r.proyectoIds), ...(etiqueta ? { etiqueta } : {}), cadencia: r.cadencia };
  });
  if (b.sinReunion.length) reuniones.push({ proyecto_ids: enOrden(b.sinReunion), cadencia: 'no_se_genera' });
  return reuniones;
}

// ─── Historial ─────────────────────────────────────────────────────────────

export interface ContextoHistorial {
  catalogo: ReadonlyMap<string, Pick<ElementoCatalogo, 'nombre' | 'unidad'>>;
  /** desarrollador_id → cliente. */
  clientes: ReadonlyMap<string, string>;
  /** proyecto_id → nombre. */
  proyectos: ReadonlyMap<string, string>;
  /** id de consola_usuarios → nombre (por si la base guarda el id de quien cambió). */
  personas: ReadonlyMap<string, string>;
}

export interface LineaHistorial {
  id: string;
  elemento: string;
  cliente: string;
  reunion: string;
  cadencia: string;
  desde: string;
  quien: string;
  motivo: string | null;
  vigente: boolean;
  reemplazo: string | null;
}

function persona(valor: string | null, personas: ReadonlyMap<string, string>): string {
  if (!valor) return '—';
  return personas.get(valor) ?? valor;
}

export function lineaHistorial(r: ReglaConfig, ctx: ContextoHistorial): LineaHistorial {
  const elemento = ctx.catalogo.get(r.catalogo_id);
  let reunion = '—';
  if (elemento?.unidad === 'proyecto') {
    if (!r.proyecto_ids) reunion = 'Todos los proyectos';
    else if (r.etiqueta) reunion = r.etiqueta;
    else reunion = r.proyecto_ids.map(id => ctx.proyectos.get(id) ?? 'Proyecto fuera de la cartera').join(' + ');
  }
  const baja = [
    `Reemplazada por ${persona(r.baja_por, ctx.personas)}`,
    r.baja_en ? etiquetaFechaHora(r.baja_en) : null,
    r.baja_motivo?.trim() || null,
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    id: r.id,
    elemento: elemento?.nombre ?? 'Elemento del catálogo',
    cliente: r.desarrollador_id ? (ctx.clientes.get(r.desarrollador_id) ?? 'Cliente fuera de la cartera') : 'Toda la cartera',
    reunion,
    cadencia: etiquetaCadencia(r.cadencia),
    desde: `desde ${r.desde_semana}`,
    quien: `${persona(r.creado_por, ctx.personas)} · ${etiquetaFechaHora(r.creado_en)}`,
    motivo: r.motivo?.trim() || null,
    vigente: r.activo,
    reemplazo: r.activo ? null : baja,
  };
}

// ─── Para quién es una instancia ───────────────────────────────────────────

/** "Para quién": todos los CSA, o solo los elegidos. */
export interface Alcance {
  todos: boolean;
  usuarioIds: string[];
}

export const PARA_TODOS: Alcance = { todos: true, usuarioIds: [] };

/** catalogoId → los CSA asignados (activos), por nombre y PRUEBA al final. */
export type AsignadosPorInstancia = ReadonlyMap<string, CsaConfigurable[]>;

/** Agrupa las asignaciones por instancia, con el `csa_nombre` del directorio. */
export function asignadosPorInstancia(
  asignaciones: Pick<AsignacionCsa, 'catalogo_id' | 'usuario_id'>[],
  directorio: FilaDirectorio[],
): Map<string, CsaConfigurable[]> {
  const nombres = new Map(directorio.map(u => [u.id, u.csa_nombre ?? u.nombre]));
  const mapa = new Map<string, CsaConfigurable[]>();
  for (const a of asignaciones) {
    const csaNombre = nombres.get(a.usuario_id);
    if (!csaNombre) continue;
    const lista = mapa.get(a.catalogo_id) ?? [];
    if (!lista.some(c => c.id === a.usuario_id)) lista.push({ id: a.usuario_id, csaNombre });
    mapa.set(a.catalogo_id, lista);
  }
  for (const lista of mapa.values()) lista.sort(ordenCsa);
  return mapa;
}

/** Columna "Para": "Todos"; hasta 3 nombres; o "Gina, Enrique y 2 más" con la lista completa en el tooltip. */
export function textoPara(paraTodos: boolean, nombres: string[]): { texto: string; tooltip: string | null } {
  if (paraTodos) return { texto: 'Todos', tooltip: null };
  if (!nombres.length) return { texto: '—', tooltip: null };
  if (nombres.length <= 3) return { texto: nombres.join(', '), tooltip: null };
  return { texto: `${nombres.slice(0, 2).join(', ')} y ${nombres.length - 2} más`, tooltip: nombres.join(', ') };
}

/** En una frase: "todos los CSA" o "Gina, Enrique". */
export function paraEnFrase(paraTodos: boolean, nombres: string[]): string {
  return paraTodos || !nombres.length ? 'todos los CSA' : nombres.join(', ');
}

/** Los nombres de los CSA elegidos, en el orden de la lista (PRUEBA al final). */
export function nombresDeAlcance(a: Alcance, csas: CsaConfigurable[]): string[] {
  const elegidos = new Set(a.usuarioIds);
  return csas.filter(c => elegidos.has(c.id)).map(c => c.csaNombre);
}

/** "Para quién" de una instancia hoy, solo con CSA que se pueden elegir (activos). */
export function alcanceDe(paraTodos: boolean, asignados: CsaConfigurable[], csas: CsaConfigurable[]): Alcance {
  if (paraTodos) return PARA_TODOS;
  const activos = new Set(csas.map(c => c.id));
  return { todos: false, usuarioIds: asignados.map(c => c.id).filter(id => activos.has(id)) };
}

/** `p_usuario_ids`: null = todos los CSA. */
export function usuarioIdsDeAlcance(a: Alcance): string[] | null {
  return a.todos ? null : [...a.usuarioIds];
}

export function mismoAlcance(a: Alcance, b: Alcance): boolean {
  if (a.todos || b.todos) return a.todos === b.todos;
  const x = new Set(a.usuarioIds);
  return x.size === new Set(b.usuarioIds).size && b.usuarioIds.every(id => x.has(id));
}

/** "Solo algunos CSA" necesita al menos uno. */
export function validarAlcance(a: Alcance): string | null {
  return !a.todos && !a.usuarioIds.length ? 'Elige al menos un CSA.' : null;
}

/** Aviso al eliminar una retirada. */
export function textoEliminada(filasHistoricas: number): string {
  if (filasHistoricas === 1) return 'Eliminada. Queda 1 fila de semanas pasadas en el historial.';
  return `Eliminada. Quedan ${filasHistoricas} filas de semanas pasadas en el historial.`;
}

// ─── Catálogo de la rutina · todos los CSA ─────────────────────────────────

const UNIDADES_TABLA: Record<string, string> = {
  portafolio: 'Portafolio',
  cliente: 'Cliente',
  proyecto: 'Proyecto',
};

/** Unidad en las tablas: 'Portafolio', 'Cliente', 'Proyecto'. */
export function etiquetaUnidadTabla(unidad: string): string {
  return UNIDADES_TABLA[unidad] ?? unidad;
}

/** Clave de una cadencia del catálogo: 'semanal', 'diaria', 'mensual', 'segun_contrato', 'por_evento'. */
export function claveCadencia(cadencia: string | null): string {
  const c = normalizar(cadencia);
  return c.includes('contrato') ? 'segun_contrato' : c.replace(/[\s-]+/g, '_');
}

const CADENCIAS_CATALOGO: Record<string, string> = {
  semanal: 'Semanal',
  diaria: 'L–V',
  mensual: 'Mensual · semana 1',
  segun_contrato: 'Según contrato',
  por_evento: 'Por evento',
};

/**
 * Cadencia en las tablas del catálogo, con el día sugerido: 'Semanal · mar–jue',
 * 'L–V', 'Mensual · semana 1', 'Según contrato', 'Por evento'.
 */
export function cadenciaDelCatalogo(cadencia: string, diaSugerido: string | null): string {
  const base = CADENCIAS_CATALOGO[claveCadencia(cadencia)] ?? etiquetaCadencia(cadencia);
  const dia = diaSugerido?.trim();
  return dia && !normalizar(base).includes(normalizar(dia)) ? `${base} · ${dia}` : base;
}

const LA_GENERA: Record<string, string> = {
  semanal: 'El sistema, cada lunes',
  diaria: 'Una fila por semana, casillas L–V',
  mensual: 'El sistema, al abrir el mes',
  segun_contrato: 'Según la cadencia del contrato',
  por_evento: 'El CSA, cuando ocurre',
};

/** Columna "La genera". */
export function laGenera(cadencia: string): string {
  return LA_GENERA[claveCadencia(cadencia)] ?? 'El sistema';
}

/** 'Activa', o 'Desde S50' si empieza a generarse después de la semana en curso. */
export function estadoDelCatalogo(vigenteDesde: string | null, semanaActual: string | null): string {
  return vigenteDesde && semanaActual && compararSemanas(vigenteDesde, semanaActual) > 0
    ? `Desde ${semanaCorta(vigenteDesde)}`
    : 'Activa';
}

export interface FilaDelCatalogo {
  id: string;
  nombre: string;
  notas: string | null;
  cadencia: string;
  unidad: string;
  laGenera: string;
  estado: string;
  /** Todavía no se genera: empieza después de la semana en curso. */
  porEmpezar: boolean;
  paraTodos: boolean;
  /** Los CSA asignados, si no es para todos. */
  asignados: CsaConfigurable[];
  /** Columna "Para" y su tooltip (la lista completa, si se cortó). */
  para: string;
  paraTooltip: string | null;
  /** "todos los CSA" o "Gina, Enrique", para las frases. */
  paraFrase: string;
}

function filaDelCatalogo(c: ElementoCatalogo, semanaActual: string | null, asignados: AsignadosPorInstancia): FilaDelCatalogo {
  const estado = estadoDelCatalogo(c.vigente_desde, semanaActual);
  const suyos = c.para_todos ? [] : (asignados.get(c.id) ?? []);
  const nombres = suyos.map(a => a.csaNombre);
  const para = textoPara(c.para_todos, nombres);
  return {
    id: c.id,
    nombre: c.nombre,
    notas: c.notas?.trim() || null,
    cadencia: cadenciaDelCatalogo(c.cadencia, c.dia_sugerido),
    unidad: etiquetaUnidadTabla(c.unidad),
    laGenera: laGenera(c.cadencia),
    estado,
    porEmpezar: estado !== 'Activa',
    paraTodos: c.para_todos,
    asignados: suyos,
    para: para.texto,
    paraTooltip: para.tooltip,
    paraFrase: paraEnFrase(c.para_todos, nombres),
  };
}

/** Las instancias activas del catálogo, en `orden`, con para quién son. */
export function filasDelCatalogo(
  catalogo: ElementoCatalogo[],
  semanaActual: string | null,
  asignados: AsignadosPorInstancia = new Map(),
): FilaDelCatalogo[] {
  return catalogo
    .filter(c => c.activo)
    .sort((a, b) => a.orden - b.orden)
    .map(c => filaDelCatalogo(c, semanaActual, asignados));
}

export interface RetiradaDelCatalogo extends FilaDelCatalogo {
  /** 'Retirada por … · fecha · desde S50 · motivo', del historial del catálogo. */
  detalle: string;
}

/** Las retiradas (`activo = false`), en `orden`, con su último retiro. Las eliminadas ya no llegan aquí. */
export function retiradasDelCatalogo(
  catalogo: ElementoCatalogo[],
  cambios: CambioCatalogo[],
  personas: ReadonlyMap<string, string>,
  asignados: AsignadosPorInstancia = new Map(),
): RetiradaDelCatalogo[] {
  return catalogo
    .filter(c => !c.activo)
    .sort((a, b) => a.orden - b.orden)
    .map(c => {
      const retiro = cambios
        .filter(x => x.catalogo_id === c.id && x.accion === 'retiro')
        .sort((a, b) => b.en.localeCompare(a.en))[0];
      const detalle = retiro
        ? [
            `Retirada por ${persona(retiro.por, personas)}`,
            etiquetaFechaHora(retiro.en),
            `desde ${retiro.desde_semana}`,
            retiro.motivo?.trim() || null,
          ]
            .filter(Boolean)
            .join(' · ')
        : 'Retirada';
      return { ...filaDelCatalogo(c, null, asignados), estado: 'Retirada', porEmpezar: false, detalle };
    });
}

/** Mensaje al reactivar: para quién vuelve, si se sabe. */
export function textoReactivar(f: Pick<FilaDelCatalogo, 'paraTodos' | 'asignados' | 'paraFrase'>, desde: string): string {
  if (f.paraTodos) return `Vuelve a generarse para todos los CSA desde ${desde}.`;
  if (f.asignados.length) return `Vuelve a generarse para ${f.paraFrase} desde ${desde}.`;
  return `Vuelve a generarse desde ${desde}, para los CSA que tenga asignados.`;
}

/** Aviso al retirar: desde cuándo deja de generarse y cuántas filas de esta semana siguen pendientes. */
export function textoRetirada(desde: string | null, pendientes: number): string {
  const inicio = `Retirada. Deja de generarse desde ${desde ?? 'la próxima semana'}.`;
  if (pendientes <= 0) return `${inicio} Esta semana no quedan filas pendientes.`;
  if (pendientes === 1) return `${inicio} Esta semana queda 1 fila pendiente; cada CSA la cierra o la salta.`;
  return `${inicio} Esta semana quedan ${pendientes} filas pendientes; cada CSA las cierra o las salta.`;
}

const ACCIONES_CATALOGO: Record<string, string> = {
  alta: 'Alta',
  retiro: 'Retiro',
  reactivacion: 'Reactivación',
  alcance: 'Cambio de CSA',
  eliminacion: 'Eliminación',
};

export interface LineaCambioCatalogo {
  id: string;
  fecha: string;
  instancia: string;
  accion: string;
  motivo: string;
  desde: string;
  quien: string;
}

/**
 * Una línea del "Historial del catálogo". El nombre viene con el cambio, así que
 * los cambios de una eliminada siguen con su nombre aunque ya no esté en el catálogo.
 */
export function lineaCambioCatalogo(
  c: CambioCatalogo,
  nombres: ReadonlyMap<string, string>,
  personas: ReadonlyMap<string, string>,
): LineaCambioCatalogo {
  return {
    id: c.id,
    fecha: etiquetaFechaHora(c.en),
    instancia: c.instancia ?? nombres.get(c.catalogo_id) ?? '—',
    accion: ACCIONES_CATALOGO[c.accion] ?? c.accion,
    motivo: c.motivo?.trim() || '—',
    desde: `desde ${c.desde_semana}`,
    quien: persona(c.por, personas),
  };
}

// ─── Agregar al catálogo ───────────────────────────────────────────────────

export const UNIDADES_NUEVA: Opcion[] = [
  { valor: 'portafolio', etiqueta: 'Por CSA (portafolio)' },
  { valor: 'cliente', etiqueta: 'Por cliente' },
  { valor: 'proyecto', etiqueta: 'Por proyecto' },
];

/** Cadencias de una instancia nueva. "Según contrato" solo en las de cliente; no hay "cada 2 semanas" en el catálogo. */
export function cadenciasDeUnidad(unidad: string): Opcion[] {
  return [
    { valor: 'semanal', etiqueta: 'Semanal' },
    { valor: 'diaria', etiqueta: 'Diaria (una fila por semana, casillas L–V)' },
    { valor: 'mensual', etiqueta: 'Mensual (primera semana del mes)' },
    ...(unidad === 'cliente' ? [{ valor: 'segun_contrato', etiqueta: 'Según contrato' }] : []),
    { valor: 'por_evento', etiqueta: 'Por evento (la crea el CSA cuando ocurre)' },
  ];
}

/** "Después de": las activas en `orden`, y "Al final" (valor vacío) primero. */
export function opcionesPosicion(catalogo: ElementoCatalogo[]): Opcion[] {
  return [
    { valor: '', etiqueta: 'Al final' },
    ...catalogo
      .filter(c => c.activo)
      .sort((a, b) => a.orden - b.orden)
      .map(c => ({ valor: c.id, etiqueta: c.nombre })),
  ];
}

export interface FormInstancia {
  nombre: string;
  unidad: string;
  cadencia: string;
  motivo: string;
}

/** Lo que el formulario puede revisar; la base revisa lo mismo y más. */
export function validarInstancia(f: FormInstancia, catalogo: Pick<ElementoCatalogo, 'nombre' | 'activo'>[]): string | null {
  const nombre = f.nombre.trim();
  if (nombre.length < 3 || nombre.length > 80) return 'El nombre debe tener entre 3 y 80 caracteres.';
  if (catalogo.some(c => c.activo && normalizar(c.nombre) === normalizar(nombre))) {
    return 'Ya hay una instancia activa con ese nombre.';
  }
  if (!UNIDADES_NUEVA.some(u => u.valor === f.unidad)) return 'Elige la unidad.';
  if (f.cadencia === 'segun_contrato' && f.unidad !== 'cliente') return '"Según contrato" solo aplica a instancias por cliente.';
  if (!cadenciasDeUnidad(f.unidad).some(c => c.valor === f.cadencia)) return 'Elige la cadencia.';
  return validarMotivo(f.motivo);
}

/** Motivo obligatorio (agregar, retirar, reactivar, quitar de un CSA), máx. 300. */
export function validarMotivo(motivo: string): string | null {
  const m = motivo.trim();
  if (!m) return 'Escribe el motivo.';
  if (m.length > 300) return 'El motivo admite hasta 300 caracteres.';
  return null;
}

// ─── Rutina de un CSA (vista previa) ───────────────────────────────────────

/** Todas las filas del plan de una tarjeta. */
export function filasDeTarjeta(t: Tarjeta): FilaPlan[] {
  return t.unidad === 'proyecto' ? t.bloques.flatMap(b => b.reuniones) : t.lineas;
}

/**
 * La fila que dice que se le quitó al CSA: `quitada_del_csa`, o en cartera la
 * regla "no se genera" (es la misma regla).
 */
function filaQuitada(t: Tarjeta): FilaPlan | null {
  const filas = filasDeTarjeta(t);
  const marcada = filas.find(f => f.quitada_del_csa);
  if (marcada) return marcada;
  const cartera =
    t.unidad === 'portafolio' && filas.length > 0 && filas.every(f => f.origen === 'configurado' && f.cadencia === 'no_se_genera');
  return cartera ? filas[0] : null;
}

/** Quitada al CSA: mientras tanto, sus selects y "Ajustar reuniones" no se usan. */
export function estaQuitada(t: Tarjeta): boolean {
  return filaQuitada(t) !== null;
}

/** "Quitada a {CSA} desde 2026-S50 · motivo · quién". */
export function bannerQuitada(t: Tarjeta, csaNombre: string): string | null {
  const f = filaQuitada(t);
  if (!f) return null;
  return [`Quitada a ${csaNombre}${f.desde_semana ? ` desde ${f.desde_semana}` : ''}`, f.motivo?.trim() || null, f.configurado_por]
    .filter(Boolean)
    .join(' · ');
}

export interface FilaCatalogo {
  catalogoId: string;
  nombre: string;
  notas: string | null;
  orden: number;
  unidad: string;
  cadencia: string;
  diaSugerido: string | null;
  porEvento: boolean;
  /** Lo que genera para el CSA en la semana elegida; null si no tiene filas. */
  tarjeta: Tarjeta | null;
  /** Columna "Clientes". */
  clientes: string;
  /** Línea chica bajo los clientes (ajustes, lo que no se genera esa semana). */
  nota: string | null;
  quitada: boolean;
  /** Solo para algunos CSA: sus nombres (para el tooltip del chip). null = para todos. */
  soloAlgunos: string | null;
}

/** Para quién es cada instancia, visto desde un CSA. */
export interface AlcanceDelCsa {
  csaId: string | null;
  asignados: AsignadosPorInstancia;
}

function notaDeTarjeta(t: Tarjeta, semana: string): string | null {
  const filas = filasDeTarjeta(t);
  const ajustados = new Set(filas.filter(f => f.origen === 'configurado').map(f => f.desarrollador_id ?? 'cartera')).size;
  const noSe = filas.filter(f => !f.se_genera).length;
  const partes: string[] = [];
  if (ajustados) {
    partes.push(t.unidad === 'portafolio' ? 'Ajustada' : `Ajustada en ${ajustados} ${ajustados === 1 ? 'cliente' : 'clientes'}`);
  }
  if (noSe === filas.length) partes.push(`No se genera en ${semanaCorta(semana)}`);
  else if (noSe) partes.push(`${noSe} de ${filas.length} no se generan en ${semanaCorta(semana)}`);
  return partes.length ? partes.join(' · ') : null;
}

/**
 * Una fila por instancia activa del catálogo que le toca al CSA, en `orden`,
 * con lo que genera para él en la semana elegida. Si el catálogo no cargó,
 * salen las del plan. Una retirada no sale aquí aunque el plan la traiga. Una
 * que es solo para algunos CSA sale si el CSA es uno de ellos o si el plan la
 * trae (el plan ya solo trae las que le tocan).
 */
export function armarFilasCatalogo(
  catalogo: ElementoCatalogo[],
  tarjetas: Tarjeta[],
  semana: string,
  csaNombre: string,
  alcance: AlcanceDelCsa = { csaId: null, asignados: new Map() },
): FilaCatalogo[] {
  const porId = new Map(tarjetas.map(t => [t.catalogoId, t]));
  const asignadosA = (id: string) => alcance.asignados.get(id) ?? [];
  const leToca = (c: ElementoCatalogo) =>
    c.para_todos || porId.has(c.id) || (!!alcance.csaId && asignadosA(c.id).some(a => a.id === alcance.csaId));
  const elementos = catalogo.filter(c => c.activo && leToca(c));
  const conocidos = new Set(catalogo.map(c => c.id));
  const base = [
    ...elementos.map(c => ({
      catalogoId: c.id,
      nombre: c.nombre,
      notas: c.notas,
      orden: c.orden,
      unidad: c.unidad,
      cadencia: c.cadencia,
      diaSugerido: c.dia_sugerido,
      soloAlgunos: c.para_todos ? null : asignadosA(c.id).map(a => a.csaNombre).join(', ') || 'Solo algunos CSA',
    })),
    ...tarjetas
      .filter(t => !conocidos.has(t.catalogoId))
      .map(t => ({
        catalogoId: t.catalogoId,
        nombre: t.nombre,
        notas: null,
        orden: t.orden,
        unidad: t.unidad,
        cadencia: t.cadenciaCatalogo,
        diaSugerido: t.diaSugerido,
        soloAlgunos: null,
      })),
  ];
  return base
    .map(e => {
      const tarjeta = porId.get(e.catalogoId) ?? null;
      const porEvento = esPorEvento(e.cadencia);
      const quitada = !!tarjeta && estaQuitada(tarjeta);
      let clientes: string;
      if (porEvento) clientes = '—';
      else if (!tarjeta) clientes = `Sin filas para ${csaNombre}`;
      else if (e.unidad === 'portafolio') clientes = 'Toda la cartera';
      else {
        const nombres = new Set(filasDeTarjeta(tarjeta).map(f => f.cliente_nombre ?? 'Sin cliente'));
        clientes = [...nombres].sort((a, b) => a.localeCompare(b)).join(', ');
      }
      let nota: string | null = null;
      if (porEvento) nota = 'La crea el CSA cuando ocurre';
      else if (quitada) nota = `Quitada a ${csaNombre}`;
      else if (tarjeta) nota = notaDeTarjeta(tarjeta, semana);
      return { ...e, porEvento, tarjeta, clientes, nota, quitada };
    })
    .sort((a, b) => a.orden - b.orden);
}
