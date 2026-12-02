import {
  buscarResponsable,
  normalizarNombre,
  conPrefijoPrueba,
  esDePrueba,
  etiquetaRol,
  etiquetaTipo,
  validarActividad,
  validarResponsable,
} from './actividad.logica';

describe('consolas · captura de actividades', () => {
  const completa = { titulo: 'Llamar a 50 leads', metricaExito: '50 llamadas', responsableRol: 'asesor', vence: '2026-11-27' };

  it('pide los cuatro elementos', () => {
    expect(validarActividad(completa)).toBeNull();
    expect(validarActividad({ ...completa, titulo: ' ' })).not.toBeNull();
    expect(validarActividad({ ...completa, responsableRol: '' })).not.toBeNull();
    expect(validarActividad({ ...completa, vence: '' })).not.toBeNull();
    expect(validarActividad({ ...completa, metricaExito: '' })).not.toBeNull();
  });

  it('el CSA de prueba siempre guarda con [PRUEBA], sin duplicarlo', () => {
    expect(conPrefijoPrueba('Llamar', true)).toBe('[PRUEBA] Llamar');
    expect(conPrefijoPrueba('[PRUEBA] Llamar', true)).toBe('[PRUEBA] Llamar');
    expect(conPrefijoPrueba(' Llamar ', false)).toBe('Llamar');
  });

  it('reconoce lo creado en pruebas', () => {
    expect(esDePrueba('[PRUEBA] Luis')).toBeTrue();
    expect(esDePrueba('Luis Mendoza')).toBeFalse();
  });

  it('encuentra la persona por nombre: sin acentos, sin mayúsculas, antes del paréntesis', () => {
    const lista = [
      { id: 'r1', nombre: 'Luis Méndez' },
      { id: 'r2', nombre: '[PRUEBA] Gerente de prueba' },
      { id: 'r3', nombre: 'Ana Ruiz' },
      { id: 'r4', nombre: 'ana ruíz' },
    ];
    expect(normalizarNombre('  Luis  MÉNDEZ (gerente) ')).toBe('luis mendez');
    expect(buscarResponsable('luis mendez (Gerente de ventas)', lista, false)).toBe('r1');
    expect(buscarResponsable('Gerente de prueba', lista, true)).toBe('r2');
    expect(buscarResponsable('Gerente de prueba', lista, false)).toBeNull();
    expect(buscarResponsable('Ana Ruiz', lista, false)).toBeNull(); // dos coinciden: no adivina
    expect(buscarResponsable(null, lista, false)).toBeNull();
    expect(buscarResponsable('Nadie', lista, false)).toBeNull();
  });

  it('una persona nueva pide nombre y tipo', () => {
    expect(validarResponsable({ nombre: 'Luis', tipo: 'cliente' })).toBeNull();
    expect(validarResponsable({ nombre: '', tipo: 'cliente' })).not.toBeNull();
    expect(validarResponsable({ nombre: 'Luis', tipo: '' })).not.toBeNull();
  });

  it('etiqueta roles y tipos', () => {
    expect(etiquetaRol('area_revo')).toBe('Área Revo');
    expect(etiquetaRol(null)).toBe('Sin rol');
    expect(etiquetaTipo('revo')).toBe('Revo');
  });
});
