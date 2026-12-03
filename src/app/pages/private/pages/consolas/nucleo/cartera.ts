// La cartera de un CSA: los clientes y proyectos de su propia rutina
// (rutina_instancias). Es la única fuente de clientes y proyectos de las
// consolas: nunca texto libre. Cada CSA solo ve los suyos.
//
// Una fila de la rutina puede cubrir varios proyectos (una pre-junta agrupada
// por la configuración del director): sus proyectos vienen en `proyecto_ids` y
// su `proyecto_nombre` es el nombre de la reunión, no el de un proyecto. Los
// nombres de esos proyectos salen de la lista madre (`Proyectos`, por id).

/** Un proyecto que lleva el CSA, tal como aparece en su rutina (nombres de la lista madre). */
export interface ProyectoDelCsa {
  proyectoId: string;
  proyectoNombre: string;
  clienteNombre: string | null;
}

export interface Cartera {
  proyectos: ProyectoDelCsa[];
  clientes: string[];
}

export const CARTERA_VACIA: Cartera = { proyectos: [], clientes: [] };

export interface FilaConCartera {
  proyecto_id: string | null;
  proyecto_nombre: string | null;
  cliente_nombre: string | null;
  /** Proyectos que cubre la fila (reunión agrupada). Solo lectura para la app. */
  proyecto_ids?: string[] | null;
  /** Regla de `rutina_config` que produjo la fila; null = estándar. */
  config_id?: string | null;
}

/** La fila cubre más de un proyecto: una reunión agrupada. */
export function esAgrupada(f: Pick<FilaConCartera, 'proyecto_ids'>): boolean {
  return (f.proyecto_ids?.length ?? 0) > 1;
}

/**
 * En una fila estándar de un solo proyecto, `proyecto_nombre` es el nombre del
 * proyecto. En las demás (agrupada, o producida por una regla, que puede
 * llevar un nombre propio) es el de la reunión.
 */
function nombraSuProyecto(f: FilaConCartera): boolean {
  return !esAgrupada(f) && !f.config_id;
}

/** Proyectos que cubre la fila. */
export function proyectosDeFila(f: FilaConCartera): string[] {
  if (f.proyecto_ids?.length) return f.proyecto_ids;
  return f.proyecto_id ? [f.proyecto_id] : [];
}

/** Ids cuyo nombre hay que pedir a la lista madre (los de filas que no lo traen). */
export function idsPorNombrar(filas: FilaConCartera[]): string[] {
  const conNombre = new Set(filas.filter(nombraSuProyecto).map(f => f.proyecto_id));
  const ids = new Set<string>();
  for (const f of filas) {
    if (nombraSuProyecto(f)) continue;
    for (const id of proyectosDeFila(f)) if (!conNombre.has(id)) ids.add(id);
  }
  return [...ids];
}

/**
 * Clientes y proyectos sin repetir, en orden alfabético. `nombres` da el nombre
 * de los proyectos de filas agrupadas; un proyecto sin nombre conocido no se ofrece.
 */
export function carteraDe(filas: FilaConCartera[], nombres: ReadonlyMap<string, string> = new Map()): Cartera {
  const proyectos = new Map<string, ProyectoDelCsa>();
  const clientes = new Set<string>();
  // Primero los nombres de la rutina estándar; luego, lo que cubren las reuniones.
  for (const f of filas) {
    if (f.cliente_nombre) clientes.add(f.cliente_nombre);
    if (nombraSuProyecto(f) && f.proyecto_id && f.proyecto_nombre && !proyectos.has(f.proyecto_id)) {
      proyectos.set(f.proyecto_id, {
        proyectoId: f.proyecto_id,
        proyectoNombre: f.proyecto_nombre,
        clienteNombre: f.cliente_nombre,
      });
    }
  }
  for (const f of filas) {
    if (nombraSuProyecto(f)) continue;
    for (const id of proyectosDeFila(f)) {
      const nombre = nombres.get(id);
      if (nombre && !proyectos.has(id)) {
        proyectos.set(id, { proyectoId: id, proyectoNombre: nombre, clienteNombre: f.cliente_nombre });
      }
    }
  }
  return {
    proyectos: [...proyectos.values()].sort(
      (a, b) =>
        (a.clienteNombre ?? '').localeCompare(b.clienteNombre ?? '') || a.proyectoNombre.localeCompare(b.proyectoNombre),
    ),
    clientes: [...clientes].sort((a, b) => a.localeCompare(b)),
  };
}
