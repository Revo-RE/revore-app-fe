// Lectura del `detalle` de una actividad o propuesta, tal como lo escribe la base:
// bloques separados por una línea vacía, cada uno con su etiqueta ("Contexto:",
// "Qué incluye:", "Entregable:", "Depende de:", "Hora:", "Responsable
// propuesto:", "Fuente:", "Nota de la reunión:") y "Cita de la nota: «…»", que
// se muestra como cita. Un bloque puede traer dos líneas con etiqueta (la
// "Fuente" de lo acordado en vivo y su "Nota de la reunión"). Si no hay
// etiquetas, es texto. Las ligas (http/https) se muestran como ligas.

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
  'responsable propuesto': 'Responsable propuesto',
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
  /** El campo (o la cita) que sigue abierto: las líneas sin etiqueta del mismo bloque lo continúan. */
  let ultimo: CampoDetalle | null = null;
  let enCita = false;

  for (const linea of (texto ?? '').split(/\r?\n/)) {
    if (!linea.trim()) {
      // Línea vacía: termina el bloque.
      ultimo = null;
      enCita = false;
      continue;
    }
    const m = LINEA_CON_ETIQUETA.exec(linea);
    const etiqueta = m ? clave(m[1]) : '';
    const pareceEtiqueta = !!m && INICIO_DE_LINEA_NUEVA.test(linea);
    if (m && etiqueta === CITA) {
      cita = m[2].trim();
      enCita = true;
      ultimo = null;
    } else if (m && ETIQUETAS[etiqueta]) {
      ultimo = { etiqueta: ETIQUETAS[etiqueta], valor: m[2].trim() };
      campos.push(ultimo);
      enCita = false;
    } else if (enCita && !pareceEtiqueta) {
      cita = `${cita ?? ''} ${linea.trim()}`.trim();
    } else if (ultimo && !pareceEtiqueta) {
      // Continuación de la línea con etiqueta anterior, en el mismo bloque.
      ultimo.valor = `${ultimo.valor} ${linea.trim()}`.trim();
    } else {
      // Texto suelto, o una etiqueta que no conocemos ("Lugar: …"): va tal cual.
      sueltas.push(linea.trim());
      ultimo = null;
      enCita = false;
    }
  }
  return {
    campos,
    cita: cita ? sinComillas(cita) || null : null,
    texto: sueltas.length ? sueltas.join('\n') : null,
  };
}

// ─── Ligas dentro del texto ────────────────────────────────────────────────

export interface ParteTexto {
  texto: string;
  /** La liga, si este pedazo es una (solo http/https). */
  url: string | null;
}

const LIGA = /https?:\/\/[^\s<>«»"“”]+/g;
const SOLO_LIGA = /^https?:\/\/[^\s<>«»"“”]+$/;
/** Puntuación que cierra la frase, no la liga. */
const PUNTUACION_FINAL = /[.,;:!?'’]$/;
/** Entre el título de la nota y su liga. Los títulos traen " - " (guion): se parte en la última raya. */
const SEPARADOR_NOTA = ' — ';
/** Campos que la base escribe como "{título de la nota} — {url}". */
const CAMPOS_CON_NOTA = new Set(['Fuente', 'Nota de la reunión']);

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

/**
 * "{título de la nota} — {url}" → título y liga, partiendo en la ÚLTIMA raya
 * (" — "). null si lo que sigue a la raya no es una liga, p. ej. "acordado en
 * conversación — {contexto} (sin nota de reunión)".
 */
export function ligaDeNota(valor: string): { titulo: string; url: string } | null {
  const i = valor.lastIndexOf(SEPARADOR_NOTA);
  if (i < 0) return null;
  const url = valor.slice(i + SEPARADOR_NOTA.length).trim();
  if (!SOLO_LIGA.test(url)) return null;
  const titulo = valor.slice(0, i).trim();
  return { titulo: titulo || url, url };
}

/** Cómo se muestra el valor de un campo: "Fuente" y "Nota de la reunión" con la nota como liga. */
export function partesDeCampo(campo: CampoDetalle): ParteTexto[] {
  if (CAMPOS_CON_NOTA.has(campo.etiqueta)) {
    const nota = ligaDeNota(campo.valor);
    if (nota) return [{ texto: nota.titulo, url: nota.url }];
  }
  return conLigas(campo.valor);
}
