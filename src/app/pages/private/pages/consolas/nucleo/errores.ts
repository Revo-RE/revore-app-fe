// Traductor único de errores de la base para las consolas.
//
// Orden de revisión:
//   1. `hint` de los triggers y funciones (P0001): 'sellado', 'candado',
//      'escalamiento'; y los que traen su propio mensaje: 'propuesta',
//      'sin_acceso', 'semana', 'config', 'catalogo'.
//   2. SQLSTATE con nombre de constraint: 23514 (CHECK) y 23505 (único).
//   3. Permisos (42501 / RLS), fila no encontrada (PGRST116), sesión vencida y red.
//   4. Cualquier otro: desconocido, con el código en el detalle técnico.
//
// Ojo con el candado: tiene dos partes y llegan distinto.
//   - CHECK `candado_evidencia` (evidencia o "sin hallazgos") → 23514.
//   - Trigger (al menos una actividad derivada, o "sin hallazgos" con
//     justificación escrita) → P0001 con hint 'candado'.

export type TipoError =
  | 'sellado'
  | 'candado'
  | 'escalamiento'
  | 'propuesta'
  | 'validacion'
  | 'duplicado'
  | 'permiso'
  | 'sin_efecto'
  | 'sesion'
  | 'red'
  | 'desconocido';

/** Campo del formulario que la pantalla debe enfocar o abrir. */
export type CampoError = 'evidencia' | 'actividad' | 'justificacion' | 'motivo' | 'resolucion';

export interface ErrorConsola {
  tipo: TipoError;
  titulo: string;
  mensaje: string;
  campo?: CampoError;
  /** SQLSTATE o código de PostgREST, si lo hubo. */
  codigo?: string;
  /** Nombre del constraint que falló, si lo hubo. */
  restriccion?: string;
  /** Código y mensaje original, para mostrarlo plegado. */
  detalleTecnico?: string;
}

type Plantilla = Omit<ErrorConsola, 'codigo' | 'restriccion' | 'detalleTecnico'>;

const POR_HINT: Record<string, Plantilla> = {
  sellado: {
    tipo: 'sellado',
    titulo: 'Semana sellada',
    mensaje: 'Las semanas pasadas no se editan. Lo que ya se registró queda como histórico.',
  },
  candado: {
    tipo: 'candado',
    campo: 'actividad',
    titulo: 'Falta la actividad derivada',
    mensaje:
      'Para marcarla como hecha registra al menos una actividad que salga de esta junta, ' +
      'o marca «sin hallazgos» y escribe la justificación.',
  },
  escalamiento: {
    tipo: 'escalamiento',
    titulo: 'Solo un director',
    mensaje: 'Solo un director puede cerrar un escalamiento o cambiar uno que ya está cerrado.',
  },
};

/** Hints cuyo `message` ya es para la persona: se muestra tal cual (el texto de aquí es el respaldo). */
const HINTS_CON_MENSAJE_PROPIO: Record<string, Plantilla> = {
  propuesta: { tipo: 'propuesta', titulo: 'No se pudo', mensaje: 'La base rechazó el cambio a la propuesta.' },
  sin_acceso: { tipo: 'permiso', titulo: 'Sin acceso', mensaje: 'Solo los directores tienen acceso a esta pantalla.' },
  semana: { tipo: 'validacion', titulo: 'Semana no válida', mensaje: 'La base no acepta esa semana.' },
  config: { tipo: 'validacion', titulo: 'No se guardó', mensaje: 'La base rechazó la configuración.' },
  catalogo: { tipo: 'validacion', titulo: 'No se guardó', mensaje: 'La base rechazó el cambio al catálogo.' },
  por_evento: { tipo: 'validacion', titulo: 'No se registró', mensaje: 'La base no aceptó la mini-sesión.' },
};

const POR_CHECK: Record<string, Plantilla> = {
  candado_evidencia: {
    tipo: 'candado',
    campo: 'evidencia',
    titulo: 'Falta evidencia',
    mensaje: 'Para marcarla como hecha agrega la liga del reporte o la minuta, o marca «sin hallazgos».',
  },
  salto_con_motivo: {
    tipo: 'validacion',
    campo: 'motivo',
    titulo: 'Falta el motivo',
    mensaje: 'Escribe el motivo para saltarla.',
  },
  cierre_con_explicacion: {
    tipo: 'validacion',
    campo: 'resolucion',
    titulo: 'Falta la resolución',
    mensaje: 'Escribe la resolución.',
  },
};

const POR_UNICO: Record<string, Plantilla> = {
  una_por_semana: {
    tipo: 'duplicado',
    titulo: 'Ya existe',
    mensaje: 'Esa instancia de la rutina ya existe en esta semana.',
  },
  un_escalamiento_vivo: {
    tipo: 'duplicado',
    titulo: 'Ya existe',
    mensaje: 'Ese proyecto ya tiene un escalamiento abierto para esa métrica.',
  },
  un_color_por_semana: {
    tipo: 'duplicado',
    titulo: 'Ya existe',
    mensaje: 'Ese proyecto ya tiene color capturado para esa métrica en esta semana.',
  },
};

const GENERICOS: Record<'validacion' | 'duplicado' | 'permiso' | 'sin_efecto' | 'sesion' | 'red' | 'desconocido', Plantilla> = {
  validacion: {
    tipo: 'validacion',
    titulo: 'Faltan datos',
    mensaje: 'La base rechazó el cambio por una regla de validación.',
  },
  duplicado: {
    tipo: 'duplicado',
    titulo: 'Ya existe',
    mensaje: 'Ese registro ya existe.',
  },
  permiso: {
    tipo: 'permiso',
    titulo: 'Sin permiso',
    mensaje: 'Tu usuario no tiene permiso para hacer este cambio.',
  },
  sin_efecto: {
    tipo: 'sin_efecto',
    titulo: 'No se guardó',
    mensaje:
      'La base no aplicó el cambio: la fila ya no existe o tu usuario no tiene permiso sobre ella. ' +
      'Recarga la página.',
  },
  sesion: {
    tipo: 'sesion',
    titulo: 'Sesión vencida',
    mensaje: 'Tu sesión venció. Vuelve a entrar con Google.',
  },
  red: {
    tipo: 'red',
    titulo: 'Sin conexión',
    mensaje:
      'No hubo conexión con la base. Si estabas guardando, el cambio no se aplicó. Intenta de nuevo.',
  },
  desconocido: {
    tipo: 'desconocido',
    titulo: 'No se pudo completar',
    mensaje: 'La base respondió con un error inesperado. Si se repite, comparte el detalle técnico.',
  },
};

/** Error de "la escritura regresó 0 filas": RLS la filtró sin avisar o la fila ya no existe. */
export function errorSinEfecto(): ErrorConsola {
  return { ...GENERICOS.sin_efecto };
}

const CODIGOS_SESION = new Set(['PGRST301', 'PGRST302', 'PGRST303']);
const PATRON_RED = /failed to fetch|networkerror|fetcherror|load failed|network request failed/i;
const PATRON_RESTRICCION = /constraint "([^"]+)"/;

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

function campo(obj: unknown, nombre: string): unknown {
  return obj !== null && typeof obj === 'object' ? (obj as Record<string, unknown>)[nombre] : undefined;
}

function armar(plantilla: Plantilla, codigo: string, mensajeOriginal: string, restriccion?: string): ErrorConsola {
  const error: ErrorConsola = { ...plantilla };
  if (codigo) error.codigo = codigo;
  if (restriccion) error.restriccion = restriccion;
  const detalle = [codigo, mensajeOriginal].filter(Boolean).join(': ');
  if (detalle) error.detalleTecnico = detalle;
  return error;
}

/**
 * Convierte cualquier error (PostgrestError, AuthError, TypeError de red o
 * lo que sea) en un ErrorConsola con texto para la persona.
 */
export function traducirError(e: unknown): ErrorConsola {
  const codigo = texto(campo(e, 'code'));
  const mensaje = texto(campo(e, 'message'));
  const hint = texto(campo(e, 'hint')).trim().toLowerCase();
  const estado = campo(e, 'status');
  const restriccion = PATRON_RESTRICCION.exec(mensaje)?.[1];

  // 1. Triggers: el hint manda, sin importar el SQLSTATE.
  // Algunas funciones ya traen el mensaje para la persona, en español: se
  // muestra tal cual (propuestas; estadísticas, configuración y catálogo:
  // sin_acceso, semana, config y catalogo).
  const conMensajePropio = HINTS_CON_MENSAJE_PROPIO[hint];
  if (conMensajePropio) {
    return armar({ ...conMensajePropio, mensaje: mensaje || conMensajePropio.mensaje }, codigo, mensaje);
  }
  const porHint = POR_HINT[hint];
  if (porHint) return armar(porHint, codigo, mensaje);

  // 2. Constraints.
  if (codigo === '23514') {
    return armar((restriccion && POR_CHECK[restriccion]) || GENERICOS.validacion, codigo, mensaje, restriccion);
  }
  if (codigo === '23505') {
    return armar((restriccion && POR_UNICO[restriccion]) || GENERICOS.duplicado, codigo, mensaje, restriccion);
  }

  // 3. Permisos, fila no encontrada, sesión y red.
  if (codigo === '42501' || /row-level security/i.test(mensaje)) {
    return armar(GENERICOS.permiso, codigo, mensaje);
  }
  if (codigo === 'PGRST116') {
    return armar(GENERICOS.sin_efecto, codigo, mensaje);
  }
  if (CODIGOS_SESION.has(codigo) || estado === 401 || /\bjwt\b/i.test(mensaje)) {
    return armar(GENERICOS.sesion, codigo, mensaje);
  }
  if ((!codigo && PATRON_RED.test(mensaje)) || e instanceof TypeError) {
    return armar(GENERICOS.red, codigo, mensaje);
  }

  // 4. Lo demás.
  return armar(GENERICOS.desconocido, codigo, mensaje || String(e ?? ''));
}
