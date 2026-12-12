import { errorSinEfecto, traducirError } from './errores';

/** Error con la forma de PostgrestError. */
function pg(code: string, message: string, hint: string | null = null) {
  return { code, message, details: null, hint };
}

describe('consolas · traducirError', () => {
  describe('hints de los triggers (P0001)', () => {
    it('sellado', () => {
      const e = traducirError(pg('P0001', 'La semana 2026-S47 está sellada', 'sellado'));
      expect(e.tipo).toBe('sellado');
      expect(e.codigo).toBe('P0001');
    });

    it('candado: falta la actividad derivada o la justificación', () => {
      const e = traducirError(pg('P0001', 'Falta actividad derivada', 'candado'));
      expect(e.tipo).toBe('candado');
      expect(e.campo).toBe('actividad');
    });

    it('escalamiento: solo un director cierra o cambia uno cerrado', () => {
      const e = traducirError(pg('P0001', 'Solo dirección', 'escalamiento'));
      expect(e.tipo).toBe('escalamiento');
      expect(e.mensaje).toContain('Solo un director');
    });

    it('propuesta: muestra el mensaje de la base tal cual', () => {
      const e = traducirError(pg('P0001', 'Esa instancia ya tiene evidencia.', 'propuesta'));
      expect(e.tipo).toBe('propuesta');
      expect(e.mensaje).toBe('Esa instancia ya tiene evidencia.');
    });

    it('estadísticas: sin_acceso y semana muestran el mensaje de la base', () => {
      const sinAcceso = traducirError(pg('P0001', 'Solo los directores ven las estadísticas.', 'sin_acceso'));
      expect(sinAcceso.tipo).toBe('permiso');
      expect(sinAcceso.mensaje).toBe('Solo los directores ven las estadísticas.');
      const semana = traducirError(pg('P0001', 'La semana 2027-S10 todavía no empieza.', 'semana'));
      expect(semana.tipo).toBe('validacion');
      expect(semana.mensaje).toBe('La semana 2027-S10 todavía no empieza.');
    });

    it('configuración y catálogo: config, catalogo y sin_acceso muestran el mensaje de la base', () => {
      const config = traducirError(pg('P0001', 'Un proyecto no puede estar en dos reuniones.', 'config'));
      expect(config.tipo).toBe('validacion');
      expect(config.mensaje).toBe('Un proyecto no puede estar en dos reuniones.');
      const sinAcceso = traducirError(pg('P0001', 'Solo los directores configuran la rutina.', 'sin_acceso'));
      expect(sinAcceso.tipo).toBe('permiso');
      expect(sinAcceso.mensaje).toBe('Solo los directores configuran la rutina.');
      const catalogo = traducirError(pg('P0001', 'Ya hay una instancia activa con ese nombre.', 'catalogo'));
      expect(catalogo.tipo).toBe('validacion');
      expect(catalogo.mensaje).toBe('Ya hay una instancia activa con ese nombre.');
    });

    it('mini-sesión: por_evento muestra el mensaje de la base', () => {
      const e = traducirError(pg('P0001', 'Esa instancia no es por evento.', 'por_evento'));
      expect(e.tipo).toBe('validacion');
      expect(e.titulo).toBe('No se registró');
      expect(e.mensaje).toBe('Esa instancia no es por evento.');
      expect(traducirError(pg('P0001', '', 'por_evento')).mensaje).toBe('La base no aceptó la mini-sesión.');
    });

    it('el hint manda aunque el SQLSTATE sea otro, y tolera mayúsculas y espacios', () => {
      expect(traducirError(pg('XX000', 'x', ' Sellado ')).tipo).toBe('sellado');
    });
  });

  describe('CHECK (23514)', () => {
    it('candado_evidencia: falta evidencia', () => {
      const e = traducirError(
        pg('23514', 'new row for relation "rutina_instancias" violates check constraint "candado_evidencia"'),
      );
      expect(e.tipo).toBe('candado');
      expect(e.campo).toBe('evidencia');
      expect(e.restriccion).toBe('candado_evidencia');
    });

    it('salto_con_motivo', () => {
      const e = traducirError(pg('23514', 'violates check constraint "salto_con_motivo"'));
      expect(e.tipo).toBe('validacion');
      expect(e.campo).toBe('motivo');
    });

    it('cierre_con_explicacion: "Escribe la resolución."', () => {
      const e = traducirError(pg('23514', 'violates check constraint "cierre_con_explicacion"'));
      expect(e.tipo).toBe('validacion');
      expect(e.campo).toBe('resolucion');
      expect(e.mensaje).toBe('Escribe la resolución.');
    });

    it('un CHECK desconocido es validación genérica', () => {
      const e = traducirError(pg('23514', 'violates check constraint "otro_check"'));
      expect(e.tipo).toBe('validacion');
      expect(e.restriccion).toBe('otro_check');
    });
  });

  describe('únicos (23505)', () => {
    for (const nombre of ['una_por_semana', 'un_escalamiento_vivo', 'un_color_por_semana', 'otro_unico']) {
      it(nombre, () => {
        const e = traducirError(pg('23505', `duplicate key value violates unique constraint "${nombre}"`));
        expect(e.tipo).toBe('duplicado');
        expect(e.restriccion).toBe(nombre);
      });
    }

    it('una_por_semana tiene su propio texto', () => {
      const e = traducirError(pg('23505', 'violates unique constraint "una_por_semana"'));
      expect(e.mensaje).toContain('rutina');
    });
  });

  it('permiso: 42501 o mensaje de RLS', () => {
    expect(traducirError(pg('42501', 'permission denied for table actividades')).tipo).toBe('permiso');
    expect(
      traducirError(pg('', 'new row violates row-level security policy for table "actividades"')).tipo,
    ).toBe('permiso');
  });

  it('sin efecto: PGRST116 y el error armado por la capa de datos', () => {
    expect(traducirError(pg('PGRST116', 'JSON object requested, multiple (or no) rows returned')).tipo).toBe(
      'sin_efecto',
    );
    expect(errorSinEfecto().tipo).toBe('sin_efecto');
  });

  it('sesión vencida', () => {
    expect(traducirError(pg('PGRST303', 'JWT expired')).tipo).toBe('sesion');
    expect(traducirError(pg('PGRST301', 'x')).tipo).toBe('sesion');
    expect(traducirError({ message: 'Unauthorized', status: 401 }).tipo).toBe('sesion');
  });

  it('red', () => {
    expect(traducirError(pg('', 'TypeError: Failed to fetch')).tipo).toBe('red');
    expect(traducirError(new TypeError('Load failed')).tipo).toBe('red');
  });

  it('desconocido, con el código en el detalle técnico', () => {
    const e = traducirError(pg('XX000', 'algo raro'));
    expect(e.tipo).toBe('desconocido');
    expect(e.detalleTecnico).toBe('XX000: algo raro');
    expect(traducirError(undefined).tipo).toBe('desconocido');
    expect(traducirError('texto suelto').tipo).toBe('desconocido');
  });
});
