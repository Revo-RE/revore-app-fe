// Lectura del `detalle` de una actividad o propuesta. Claude lo escribe en líneas
// con etiqueta ("Contexto:", "Qué incluye:", "Entregable:", "Depende de:") y, al
// aceptar, la base agrega "Cita de la nota: «…»". Si no hay etiquetas, es texto.

export interface CampoDetalle {
  etiqueta: string;
  valor: string;
}

export interface DetalleLeido {
  campos: CampoDetalle[];
  /** La frase de la nota, sin comillas. */
  cita: string | null;
  /** Lo que no tiene etiqueta (o todo el texto, si no hay ninguna). */
  texto: string | null;
}

const ETIQUETAS: Record<string, string> = {
  contexto: 'Contexto',
  'que incluye': 'Qué incluye',
  entregable: 'Entregable',
  'depende de': 'Depende de',
};
const CITA = 'cita de la nota';
const LINEA_CON_ETIQUETA = /^\s*([^:]{3,30}?)\s*:\s*(.*)$/;

function clave(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/** Quita comillas de los extremos: «…», "…", “…”. */
export function sinComillas(texto: string): string {
  return texto.trim().replace(/^[«"“'‘]+/, '').replace(/[»"”'’]+$/, '').trim();
}

export function leerDetalle(texto: string | null): DetalleLeido {
  const campos: CampoDetalle[] = [];
  const sueltas: string[] = [];
  let cita: string | null = null;
  let ultimo: CampoDetalle | null = null;

  for (const linea of (texto ?? '').split(/\r?\n/)) {
    if (!linea.trim()) continue;
    const m = LINEA_CON_ETIQUETA.exec(linea);
    const etiqueta = m ? clave(m[1]) : '';
    if (m && etiqueta === CITA) {
      cita = sinComillas(m[2]) || null;
      ultimo = null;
    } else if (m && ETIQUETAS[etiqueta]) {
      ultimo = { etiqueta: ETIQUETAS[etiqueta], valor: m[2].trim() };
      campos.push(ultimo);
    } else if (ultimo) {
      // Continuación de la línea con etiqueta anterior.
      ultimo.valor = `${ultimo.valor} ${linea.trim()}`.trim();
    } else {
      sueltas.push(linea.trim());
    }
  }
  return { campos, cita, texto: sueltas.length ? sueltas.join('\n') : null };
}
