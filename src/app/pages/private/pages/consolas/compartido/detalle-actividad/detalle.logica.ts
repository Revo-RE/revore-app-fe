// Lectura del `detalle` de una actividad o propuesta. Claude lo escribe en líneas
// con etiqueta ("Contexto:", "Qué incluye:", "Entregable:", "Depende de:",
// "Hora:") y, al aceptar, la base agrega "Cita de la nota: «…»" y, en lo acordado
// en conversación, "Fuente: …" y "Nota de la reunión: …". Si no hay etiquetas,
// es texto. Las ligas (http/https) se muestran como ligas.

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
  hora: 'Hora',
  fuente: 'Fuente',
  'nota de la reunion': 'Nota de la reunión',
};
const CITA = 'cita de la nota';
const LINEA_CON_ETIQUETA = /^\s*([^:]{3,30}?)\s*:\s*(.*)$/;
/** Una línea que empieza pegada al margen y con mayúscula: no continúa la anterior. */
const INICIO_DE_LINEA_NUEVA = /^\p{Lu}/u;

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
    } else if (ultimo && !(m && INICIO_DE_LINEA_NUEVA.test(linea))) {
      // Continuación de la línea con etiqueta anterior.
      ultimo.valor = `${ultimo.valor} ${linea.trim()}`.trim();
    } else {
      // Texto suelto, o una etiqueta que no conocemos ("Lugar: …"): va tal cual.
      sueltas.push(linea.trim());
      ultimo = null;
    }
  }
  return { campos, cita, texto: sueltas.length ? sueltas.join('\n') : null };
}

// ─── Ligas dentro del texto ────────────────────────────────────────────────

export interface ParteTexto {
  texto: string;
  /** La liga, si este pedazo es una (solo http/https). */
  url: string | null;
}

const LIGA = /https?:\/\/[^\s<>«»"“”]+/g;
/** Puntuación que cierra la frase, no la liga. */
const PUNTUACION_FINAL = /[.,;:!?'’]$/;

function recortarLiga(url: string): string {
  let u = url;
  for (;;) {
    if (PUNTUACION_FINAL.test(u)) u = u.slice(0, -1);
    else if (u.endsWith(')') && (u.match(/\(/g)?.length ?? 0) < (u.match(/\)/g)?.length ?? 0)) u = u.slice(0, -1);
    else return u;
  }
}

/** Parte el texto en pedazos de texto y ligas, en orden, sin perder nada. */
export function conLigas(texto: string | null): ParteTexto[] {
  if (!texto) return [];
  const partes: ParteTexto[] = [];
  let desde = 0;
  for (const m of texto.matchAll(LIGA)) {
    const url = recortarLiga(m[0]);
    const inicio = m.index ?? 0;
    if (url.length <= 'https://'.length) continue;
    if (inicio > desde) partes.push({ texto: texto.slice(desde, inicio), url: null });
    partes.push({ texto: url, url });
    desde = inicio + url.length;
  }
  if (desde < texto.length) partes.push({ texto: texto.slice(desde), url: null });
  return partes;
}
