import { leerDetalle, sinComillas } from './detalle.logica';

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
});
