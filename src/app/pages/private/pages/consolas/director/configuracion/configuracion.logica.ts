// Lógica pura de la configuración de la rutina: sin Angular ni Supabase, para probarla aparte.
import type { FilaDirectorio } from '../../datos/usuarios.repo';
import type { ElementoCatalogo, FilaPlan, ReglaConfig, ReunionConfig } from '../../datos/configuracion.repo';
import { CSA_PRUEBA } from '../../nucleo/tipos';
import { desplazarSemana, etiquetaFecha, etiquetaFechaHora, fechaEnMexico } from '../../nucleo/semana';

// ─── CSAs y semanas ────────────────────────────────────────────────────────

export interface CsaConfigurable {
  id: string;
  csaNombre: string;
}

/** CSAs activos del directorio, por nombre; PRUEBA al final. */
export function csasConfigurables(directorio: FilaDirectorio[]): CsaConfigurable[] {
  return directorio
    .filter(u => u.rol === 'csa' && u.activo && !!u.csa_nombre)
    .map(u => ({ id: u.id, csaNombre: u.csa_nombre as string }))
    .sort(
      (a, b) =>
        Number(a.csaNombre === CSA_PRUEBA) - Number(b.csaNombre === CSA_PRUEBA) || a.csaNombre.localeCompare(b.csaNombre),
    );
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

const UNIDADES: Record<string, string> = {
  portafolio: 'Por CSA',
  cliente: 'Por cliente',
  proyecto: 'Por proyecto',
};

export function etiquetaUnidad(unidad: string): string {
  return UNIDADES[unidad] ?? unidad;
}

/** Encabezado de la tarjeta, ej. 'Semanal · mar–jue'. */
export function encabezadoCadencia(cadenciaCatalogo: string, diaSugerido: string | null): string {
  return [etiquetaCadencia(cadenciaCatalogo), diaSugerido?.trim()].filter(Boolean).join(' · ');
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

/** Elementos "por disparador" (no salen en el plan): van al final, apagados. */
export function elementosPorEvento(catalogo: ElementoCatalogo[]): ElementoCatalogo[] {
  return catalogo.filter(c => c.activo && esPorEvento(c.cadencia)).sort((a, b) => a.orden - b.orden);
}

/** Los demás elementos por proyecto del plan, para "Aplicar también a". */
export function otrosElementosPorProyecto(tarjetas: Tarjeta[], catalogoId: string): { catalogoId: string; nombre: string }[] {
  return tarjetas
    .filter(t => t.unidad === 'proyecto' && t.catalogoId !== catalogoId)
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
