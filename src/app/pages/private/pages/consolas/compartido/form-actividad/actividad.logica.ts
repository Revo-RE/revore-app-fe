// Reglas de captura de una actividad: los cuatro elementos (acción, responsable,
// fecha, métrica de éxito) y las del CSA de prueba. Sin Angular, para probarlas aparte.
import { PREFIJO_PRUEBA } from '../../nucleo/tipos';

/** Roles válidos de `actividades.responsable_rol` (CHECK de la tabla). */
export const ROLES_RESPONSABLE: readonly { valor: string; etiqueta: string }[] = [
  { valor: 'direccion', etiqueta: 'Dirección' },
  { valor: 'gerente', etiqueta: 'Gerente' },
  { valor: 'asesor', etiqueta: 'Asesor' },
  { valor: 'csa', etiqueta: 'CSA' },
  { valor: 'agencia', etiqueta: 'Agencia' },
  { valor: 'proveedor', etiqueta: 'Proveedor' },
  { valor: 'area_revo', etiqueta: 'Área Revo' },
  { valor: 'tech', etiqueta: 'Tech' },
];

/** Tipos válidos de `responsables.tipo` (CHECK de la tabla). */
export const TIPOS_RESPONSABLE: readonly { valor: string; etiqueta: string }[] = [
  { valor: 'cliente', etiqueta: 'Cliente' },
  { valor: 'agencia', etiqueta: 'Agencia' },
  { valor: 'proveedor', etiqueta: 'Proveedor' },
  { valor: 'revo', etiqueta: 'Revo' },
];

export function etiquetaRol(valor: string | null): string {
  return ROLES_RESPONSABLE.find(r => r.valor === valor)?.etiqueta ?? 'Sin rol';
}

export function etiquetaTipo(valor: string | null): string {
  return TIPOS_RESPONSABLE.find(t => t.valor === valor)?.etiqueta ?? '';
}

export interface FormActividad {
  titulo: string;
  metricaExito: string;
  responsableRol: string;
  vence: string;
}

export function validarActividad(f: FormActividad): string | null {
  if (!f.titulo.trim()) return 'Escribe la acción concreta.';
  if (!f.responsableRol) return 'Elige el rol del responsable.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.vence)) return 'Elige la fecha compromiso.';
  if (!f.metricaExito.trim()) return 'Escribe la métrica de éxito.';
  return null;
}

/** Lo que el CSA de prueba crea siempre empieza con "[PRUEBA]", sin duplicarlo. */
export function conPrefijoPrueba(texto: string, esPrueba: boolean): string {
  const limpio = texto.trim();
  if (!esPrueba || limpio.startsWith(PREFIJO_PRUEBA)) return limpio;
  return `${PREFIJO_PRUEBA} ${limpio}`;
}

/** Las personas creadas en pruebas no aparecen en las listas de los CSAs reales. */
export function esDePrueba(nombre: string): boolean {
  return nombre.trim().startsWith(PREFIJO_PRUEBA);
}

export interface FormResponsable {
  nombre: string;
  tipo: string;
}

export function validarResponsable(f: FormResponsable): string | null {
  if (!f.nombre.trim()) return 'Escribe el nombre de la persona.';
  if (!f.tipo) return 'Elige de qué lado está (cliente, agencia, proveedor o Revo).';
  return null;
}
