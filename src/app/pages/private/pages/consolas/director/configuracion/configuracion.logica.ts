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

/** Cadencia en la tabla del catálogo, ej. 'Semanal · mar–jue'. */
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

// ─── Tabla del catálogo ────────────────────────────────────────────────────

const UNIDADES_TABLA: Record<string, string> = {
  portafolio: 'Portafolio',
  cliente: 'Cliente',
  proyecto: 'Proyecto',
};

/** Unidad en la tabla del catálogo: 'Portafolio', 'Cliente', 'Proyecto'. */
export function etiquetaUnidadTabla(unidad: string): string {
  return UNIDADES_TABLA[unidad] ?? unidad;
}

/** Todas las filas del plan de una tarjeta. */
export function filasDeTarjeta(t: Tarjeta): FilaPlan[] {
  return t.unidad === 'proyecto' ? t.bloques.flatMap(b => b.reuniones) : t.lineas;
}

/** Quitada de este CSA: todas sus filas tienen una regla "no se genera". */
export function estaQuitada(t: Tarjeta): boolean {
  const filas = filasDeTarjeta(t);
  return filas.length > 0 && filas.every(f => f.origen === 'configurado' && f.cadencia === 'no_se_genera');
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
 * Una fila por instancia activa del catálogo, en `orden`, con lo que genera
 * para el CSA en la semana elegida. Si el catálogo no cargó, salen las del plan.
 * Una retirada no sale aquí aunque el plan la traiga: va en "Retiradas".
 */
export function armarFilasCatalogo(
  catalogo: ElementoCatalogo[],
  tarjetas: Tarjeta[],
  semana: string,
  csaNombre: string,
): FilaCatalogo[] {
  const porId = new Map(tarjetas.map(t => [t.catalogoId, t]));
  const elementos = catalogo.filter(c => c.activo);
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
      else if (quitada) nota = `Quitada de ${csaNombre}`;
      else if (tarjeta) nota = notaDeTarjeta(tarjeta, semana);
      return { ...e, porEvento, tarjeta, clientes, nota, quitada };
    })
    .sort((a, b) => a.orden - b.orden);
}

// ─── Quitar una instancia solo a un CSA (con las reglas de siempre) ────────

/** A quién se le guarda la regla: el CSA (null) en cartera; cada cliente en los demás. */
export function destinosDeQuitar(t: Tarjeta): (string | null)[] {
  if (t.unidad === 'portafolio') return [null];
  return [...new Set(filasDeTarjeta(t).map(f => f.desarrollador_id).filter((d): d is string => !!d))];
}

/** `p_reuniones` para quitarla: "no se genera" (en proyectos, para todos los del cliente). */
export function reunionesParaQuitar(unidad: string): ReunionConfig[] {
  return unidad === 'proyecto' ? [{ proyecto_ids: null, cadencia: 'no_se_genera' }] : [{ cadencia: 'no_se_genera' }];
}

// ─── Agregar al catálogo ───────────────────────────────────────────────────

export interface Combinacion {
  unidad: string;
  cadencia: string;
}

const ORDEN_UNIDAD = ['portafolio', 'cliente', 'proyecto'];

/**
 * Combinaciones (unidad, cadencia) que ya existen en el catálogo, activas o no:
 * las únicas que acepta la base para una instancia nueva (el generador ya las conoce).
 */
export function combinaciones(catalogo: Pick<ElementoCatalogo, 'unidad' | 'cadencia'>[]): Combinacion[] {
  const vistas = new Map<string, Combinacion>();
  for (const c of catalogo) vistas.set(`${c.unidad}|${c.cadencia}`, { unidad: c.unidad, cadencia: c.cadencia });
  const rango = (u: string) => (ORDEN_UNIDAD.includes(u) ? ORDEN_UNIDAD.indexOf(u) : ORDEN_UNIDAD.length);
  return [...vistas.values()].sort(
    (a, b) => rango(a.unidad) - rango(b.unidad) || etiquetaCadencia(a.cadencia).localeCompare(etiquetaCadencia(b.cadencia)),
  );
}

export function unidadesDe(combos: Combinacion[]): Opcion[] {
  return [...new Set(combos.map(c => c.unidad))].map(u => ({ valor: u, etiqueta: etiquetaUnidadTabla(u) }));
}

export function cadenciasDeUnidad(combos: Combinacion[], unidad: string): Opcion[] {
  return combos
    .filter(c => c.unidad === unidad)
    .map(c => ({
      valor: c.cadencia,
      etiqueta: esPorEvento(c.cadencia) ? 'Por evento (la crea el CSA cuando ocurre)' : etiquetaCadencia(c.cadencia),
    }));
}

/** La cadencia con la que arranca el formulario para esa unidad: semanal si existe. */
export function cadenciaPorOmision(combos: Combinacion[], unidad: string): string {
  const opciones = cadenciasDeUnidad(combos, unidad);
  return opciones.find(o => o.valor === 'semanal')?.valor ?? opciones[0]?.valor ?? '';
}

export interface FormInstancia {
  nombre: string;
  unidad: string;
  cadencia: string;
  diaSugerido: string;
  notas: string;
}

/** Valida lo que el formulario puede saber; la base revisa lo mismo. */
export function validarInstancia(
  f: FormInstancia,
  combos: Combinacion[],
  catalogo: Pick<ElementoCatalogo, 'nombre' | 'activo'>[],
): string | null {
  const nombre = f.nombre.trim();
  if (nombre.length < 3 || nombre.length > 80) return 'El nombre debe tener entre 3 y 80 caracteres.';
  if (catalogo.some(c => c.activo && c.nombre.trim().toLowerCase() === nombre.toLowerCase())) {
    return 'Ya hay una instancia activa con ese nombre.';
  }
  if (!combos.some(c => c.unidad === f.unidad && c.cadencia === f.cadencia)) return 'Elige la unidad y la cadencia.';
  if (f.diaSugerido.trim().length > 30) return 'El día sugerido admite hasta 30 caracteres.';
  if (f.notas.trim().length > 300) return 'La nota admite hasta 300 caracteres.';
  return null;
}

// ─── Retiradas y bitácora del catálogo ─────────────────────────────────────

export interface CambioDeCatalogo {
  catalogo_id: string;
  accion: string;
  motivo: string | null;
  hecho_por: string;
  hecho_en: string;
  desde_semana: string;
}

function ultimo(cambios: CambioDeCatalogo[], catalogoId: string, accion: string): CambioDeCatalogo | undefined {
  return cambios
    .filter(c => c.catalogo_id === catalogoId && c.accion === accion)
    .sort((a, b) => b.hecho_en.localeCompare(a.hecho_en))[0];
}

function describirCambio(verbo: string, c: CambioDeCatalogo, personas: ReadonlyMap<string, string>): string {
  return [
    `${verbo} por ${persona(c.hecho_por, personas)}`,
    etiquetaFechaHora(c.hecho_en),
    `desde ${c.desde_semana}`,
    c.motivo?.trim() || null,
  ]
    .filter(Boolean)
    .join(' · ');
}

export interface Retirada {
  catalogoId: string;
  nombre: string;
  unidad: string;
  cadencia: string;
  detalle: string;
}

/** Instancias retiradas (activo = false), por nombre, con quién y por qué si está en la bitácora. */
export function retiradas(
  catalogo: ElementoCatalogo[],
  cambios: CambioDeCatalogo[],
  personas: ReadonlyMap<string, string>,
): Retirada[] {
  return catalogo
    .filter(c => !c.activo)
    .map(c => {
      const baja = ultimo(cambios, c.id, 'baja');
      return {
        catalogoId: c.id,
        nombre: c.nombre,
        unidad: c.unidad,
        cadencia: c.cadencia,
        detalle: baja ? describirCambio('Retirada', baja, personas) : 'Retirada antes de la bitácora del catálogo',
      };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre));
}

/** "Agregada por … · fecha · desde S50 · motivo" (o reactivada), si está en la bitácora. */
export function altaDe(catalogoId: string, cambios: CambioDeCatalogo[], personas: ReadonlyMap<string, string>): string | null {
  const mas = cambios
    .filter(c => c.catalogo_id === catalogoId && (c.accion === 'alta' || c.accion === 'reactivacion'))
    .sort((a, b) => b.hecho_en.localeCompare(a.hecho_en))[0];
  if (!mas) return null;
  return describirCambio(mas.accion === 'alta' ? 'Agregada' : 'Reactivada', mas, personas);
}
