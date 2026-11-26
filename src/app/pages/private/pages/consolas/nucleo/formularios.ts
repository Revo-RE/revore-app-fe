/** Solo ligas https (reporte, minuta, carpeta de Drive…). */
export function esUrlValida(texto: string): boolean {
  try {
    return new URL(texto.trim()).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Texto recortado, o null si queda vacío. */
export function textoONulo(texto: string | null | undefined): string | null {
  const limpio = (texto ?? '').trim();
  return limpio ? limpio : null;
}
