// La cartera de un CSA: los clientes y proyectos de su propia rutina
// (rutina_instancias). Es la única fuente de clientes y proyectos de las
// consolas: nunca texto libre. Cada CSA solo ve los suyos.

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

interface FilaConCartera {
  proyecto_id: string | null;
  proyecto_nombre: string | null;
  cliente_nombre: string | null;
}

/** Clientes y proyectos sin repetir, en orden alfabético. */
export function carteraDe(filas: FilaConCartera[]): Cartera {
  const proyectos = new Map<string, ProyectoDelCsa>();
  const clientes = new Set<string>();
  for (const f of filas) {
    if (f.cliente_nombre) clientes.add(f.cliente_nombre);
    if (f.proyecto_id && f.proyecto_nombre && !proyectos.has(f.proyecto_id)) {
      proyectos.set(f.proyecto_id, {
        proyectoId: f.proyecto_id,
        proyectoNombre: f.proyecto_nombre,
        clienteNombre: f.cliente_nombre,
      });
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
