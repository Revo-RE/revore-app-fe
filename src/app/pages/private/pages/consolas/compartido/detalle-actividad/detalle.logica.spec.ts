import { conLigas, leerDetalle, sinComillas } from './detalle.logica';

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

  it('lee la hora, la fuente y la nota de lo acordado en conversación', () => {
    const d = leerDetalle(
      'Contexto: Correo de seguimiento\nHora: 10:00\nFuente: acordado en conversación · Junta con Axel (Revo), 3 dic 2026, en vivo\nNota de la reunión: https://docs.google.com/document/d/abc/edit',
    );
    expect(d.campos).toEqual([
      { etiqueta: 'Contexto', valor: 'Correo de seguimiento' },
      { etiqueta: 'Hora', valor: '10:00' },
      { etiqueta: 'Fuente', valor: 'acordado en conversación · Junta con Axel (Revo), 3 dic 2026, en vivo' },
      { etiqueta: 'Nota de la reunión', valor: 'https://docs.google.com/document/d/abc/edit' },
    ]);
    expect(d.texto).toBeNull();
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
