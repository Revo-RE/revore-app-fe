import { conLigas, leerDetalle, ligaDeNota, partesDeCampo, sinComillas } from './detalle.logica';

describe('consolas · detalle con etiquetas', () => {
  it('lee las líneas con etiqueta como campos', () => {
    const d = leerDetalle('Contexto: Junta con la agencia\nQue incluye: 3 piezas\n  y un copy nuevo\nEntregable: Liga a Drive\nDepende de: aprobación del cliente');
    expect(d.campos).toEqual([
      { etiqueta: 'Contexto', valor: 'Junta con la agencia' },
      { etiqueta: 'Qué incluye', valor: '3 piezas y un copy nuevo' },
      { etiqueta: 'Entregable', valor: 'Liga a Drive' },
      { etiqueta: 'Depende de', valor: 'aprobación del cliente' },
    ]);
    expect(d.texto).toBeNull();
    expect(d.cita).toBeNull();
  });

  it('separa la cita de la nota, sin comillas', () => {
    const d = leerDetalle('Contexto: Junta interna\nCita de la nota: «Luis manda el reporte el viernes»');
    expect(d.campos).toEqual([{ etiqueta: 'Contexto', valor: 'Junta interna' }]);
    expect(d.cita).toBe('Luis manda el reporte el viernes');
  });

  it('sin etiquetas es texto', () => {
    const d = leerDetalle('Llamar a los 50 leads.\nVer contactabilidad: 65%');
    expect(d.campos).toEqual([]);
    expect(d.texto).toBe('Llamar a los 50 leads.\nVer contactabilidad: 65%');
    expect(leerDetalle(null)).toEqual({ campos: [], cita: null, texto: null });
  });

  it('quita comillas de los extremos', () => {
    expect(sinComillas(' «hola» ')).toBe('hola');
    expect(sinComillas('“hola”')).toBe('hola');
    expect(sinComillas('"hola"')).toBe('hola');
  });

  describe('el detalle tal como lo escribe la base (bloques con línea vacía)', () => {
    const URL_NOTA = 'https://docs.google.com/document/d/abc/edit';
    const CONTEXTO = 'Junta con Axel (Revo), 3 dic 2026, en vivo';
    const partes = (detalle: string, etiqueta: string) =>
      partesDeCampo(leerDetalle(detalle).campos.find(c => c.etiqueta === etiqueta)!);

    it('de una nota de Gemini: Fuente con el título como liga y la cita aparte', () => {
      const detalle = [
        'Contexto: Seguimiento de la campaña',
        'Qué incluye: 3 piezas\ny un copy nuevo',
        'Responsable propuesto: Luis (agencia)',
        `Fuente: Junta semanal - Torre Vieja — ${URL_NOTA}`,
        'Cita de la nota: «Luis manda el reporte el viernes»',
      ].join('\n\n');
      const d = leerDetalle(detalle);
      expect(d.campos).toEqual([
        { etiqueta: 'Contexto', valor: 'Seguimiento de la campaña' },
        { etiqueta: 'Qué incluye', valor: '3 piezas y un copy nuevo' },
        { etiqueta: 'Responsable propuesto', valor: 'Luis (agencia)' },
        { etiqueta: 'Fuente', valor: `Junta semanal - Torre Vieja — ${URL_NOTA}` },
      ]);
      expect(d.cita).toBe('Luis manda el reporte el viernes');
      expect(d.texto).toBeNull();
      expect(partes(detalle, 'Fuente')).toEqual([{ texto: 'Junta semanal - Torre Vieja', url: URL_NOTA }]);
    });

    it('dictado sin nota: la Fuente es texto, sin liga', () => {
      const detalle = `Hora: 10:00\n\nFuente: acordado en conversación — ${CONTEXTO} (sin nota de reunión)`;
      expect(leerDetalle(detalle).campos).toEqual([
        { etiqueta: 'Hora', valor: '10:00' },
        { etiqueta: 'Fuente', valor: `acordado en conversación — ${CONTEXTO} (sin nota de reunión)` },
      ]);
      expect(partes(detalle, 'Fuente')).toEqual([
        { texto: `acordado en conversación — ${CONTEXTO} (sin nota de reunión)`, url: null },
      ]);
    });

    it('dictado con la nota ya vinculada: Fuente y Nota de la reunión en el mismo bloque', () => {
      const detalle = `Hora: 10:00\n\nFuente: acordado en conversación — ${CONTEXTO}\nNota de la reunión: Junta Axel - Valentina — ${URL_NOTA}`;
      expect(leerDetalle(detalle).campos).toEqual([
        { etiqueta: 'Hora', valor: '10:00' },
        { etiqueta: 'Fuente', valor: `acordado en conversación — ${CONTEXTO}` },
        { etiqueta: 'Nota de la reunión', valor: `Junta Axel - Valentina — ${URL_NOTA}` },
      ]);
      expect(partes(detalle, 'Fuente')).toEqual([{ texto: `acordado en conversación — ${CONTEXTO}`, url: null }]);
      expect(partes(detalle, 'Nota de la reunión')).toEqual([{ texto: 'Junta Axel - Valentina', url: URL_NOTA }]);
    });

    it('nota vinculada después de aceptar: llega como su propio bloque al final', () => {
      const detalle = `Fuente: acordado en conversación — ${CONTEXTO} (sin nota de reunión)\n\nNota de la reunión: Junta Axel — ${URL_NOTA}`;
      const d = leerDetalle(detalle);
      expect(d.campos.map(c => c.etiqueta)).toEqual(['Fuente', 'Nota de la reunión']);
      expect(partes(detalle, 'Nota de la reunión')).toEqual([{ texto: 'Junta Axel', url: URL_NOTA }]);
    });

    it('la línea vacía cierra el campo: lo que sigue sin etiqueta es texto', () => {
      const d = leerDetalle('Contexto: Junta con la agencia\n\n\nllamar a Luis antes del viernes');
      expect(d.campos).toEqual([{ etiqueta: 'Contexto', valor: 'Junta con la agencia' }]);
      expect(d.texto).toBe('llamar a Luis antes del viernes');
    });

    it('una cita en dos líneas del mismo bloque es una sola cita', () => {
      const d = leerDetalle('Cita de la nota: «Luis manda el reporte\nel viernes»\n\nHora: 10:00');
      expect(d.cita).toBe('Luis manda el reporte el viernes');
      expect(d.campos).toEqual([{ etiqueta: 'Hora', valor: '10:00' }]);
    });
  });

  describe('título y liga de la nota', () => {
    it('parte en la última raya: los títulos traen guiones y hasta rayas', () => {
      expect(ligaDeNota('Junta - Torre Vieja — https://x.com/d')).toEqual({ titulo: 'Junta - Torre Vieja', url: 'https://x.com/d' });
      expect(ligaDeNota('Junta — Torre — https://x.com/d')).toEqual({ titulo: 'Junta — Torre', url: 'https://x.com/d' });
    });

    it('sin liga después de la raya, o sin raya, no hay liga de nota', () => {
      expect(ligaDeNota('acordado en conversación — Junta con Axel (sin nota de reunión)')).toBeNull();
      expect(ligaDeNota('Junta - Torre Vieja - https://x.com/d')).toBeNull();
      expect(ligaDeNota('https://x.com/d')).toBeNull();
      expect(ligaDeNota('Junta — javascript:alert(1)')).toBeNull();
    });

    it('fuera de Fuente y Nota de la reunión, la liga se muestra tal cual', () => {
      expect(partesDeCampo({ etiqueta: 'Entregable', valor: 'Reporte — https://x.com/r' })).toEqual([
        { texto: 'Reporte — ', url: null },
        { texto: 'https://x.com/r', url: 'https://x.com/r' },
      ]);
    });
  });

  it('una etiqueta que no conoce no se pega al campo anterior', () => {
    const d = leerDetalle('Contexto: Junta con la agencia\nLugar: oficina de Revo\n  y en línea');
    expect(d.campos).toEqual([{ etiqueta: 'Contexto', valor: 'Junta con la agencia' }]);
    expect(d.texto).toBe('Lugar: oficina de Revo\ny en línea');
  });

  describe('ligas en el texto', () => {
    it('parte el texto en texto y ligas, sin perder nada', () => {
      const texto = 'Ver https://docs.google.com/document/d/abc/edit y luego http://ejemplo.com/a?b=1.';
      const partes = conLigas(texto);
      expect(partes).toEqual([
        { texto: 'Ver ', url: null },
        { texto: 'https://docs.google.com/document/d/abc/edit', url: 'https://docs.google.com/document/d/abc/edit' },
        { texto: ' y luego ', url: null },
        { texto: 'http://ejemplo.com/a?b=1', url: 'http://ejemplo.com/a?b=1' },
        { texto: '.', url: null },
      ]);
      expect(partes.map(p => p.texto).join('')).toBe(texto);
    });

    it('deja fuera el paréntesis que cierra la frase, no el de la liga', () => {
      expect(conLigas('(https://ejemplo.com/x)').map(p => p.url)).toEqual([null, 'https://ejemplo.com/x', null]);
      expect(conLigas('https://es.wikipedia.org/wiki/Torre_(edificio)')[0].url).toBe('https://es.wikipedia.org/wiki/Torre_(edificio)');
    });

    it('sin ligas es un solo pedazo; vacío no tiene pedazos; solo http y https', () => {
      expect(conLigas('Sin ligas: 10:00')).toEqual([{ texto: 'Sin ligas: 10:00', url: null }]);
      expect(conLigas(null)).toEqual([]);
      expect(conLigas('')).toEqual([]);
      expect(conLigas('javascript:alert(1) ftp://x.com').every(p => p.url === null)).toBeTrue();
    });
  });
});
