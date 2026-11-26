import type { Actividad } from '../../datos/actividades.repo';
import {
  diasHasta,
  diferencias,
  esVencida,
  filtrar,
  formDesde,
  ordenarAbiertas,
  resumirCompromisos,
  subtitulo,
  textoVence,
  validarCambios,
} from './compromisos.logica';

const HOY = '2026-11-26';

function act(parcial: Partial<Actividad>): Actividad {
  return {
    id: 'a',
    titulo: 'Acción',
    detalle: null,
    proyecto_id: null,
    proyecto_nombre: null,
    cliente_nombre: null,
    csa_nombre: 'PRUEBA',
    responsable_id: null,
    responsable_rol: 'gerente',
    origen: 'manual',
    instancia_id: null,
    bloque: null,
    vence: '2026-12-15',
    metrica_exito: 'Métrica',
    metrica_canonica: null,
    verificacion: 'manual',
    estatus: 'pendiente',
    evidencia_url: null,
    actualizado_en: '2026-11-26T00:00:00Z',
    responsable: null,
    ...parcial,
  };
}

describe('consolas · compromisos (lógica)', () => {
  it('cuenta días de calendario hasta el vencimiento', () => {
    expect(diasHasta('2026-11-26', HOY)).toBe(0);
    expect(diasHasta('2026-11-27', HOY)).toBe(1);
    expect(diasHasta('2026-11-22', HOY)).toBe(-4);
    expect(diasHasta(null, HOY)).toBeNull();
  });

  it('escribe el vencimiento en palabras', () => {
    expect(textoVence('2026-11-26', HOY)).toBe('hoy');
    expect(textoVence('2026-11-27', HOY)).toBe('mañana');
    expect(textoVence('2026-11-25', HOY)).toBe('ayer');
    expect(textoVence('2026-11-29', HOY)).toBe('en 3 días');
    expect(textoVence('2026-11-22', HOY)).toBe('hace 4 días');
    expect(textoVence(null, HOY)).toBe('');
  });

  it('una vencida es abierta con fecha pasada', () => {
    expect(esVencida(act({ vence: '2026-11-25' }), HOY)).toBeTrue();
    expect(esVencida(act({ vence: '2026-11-25', estatus: 'cumplida' }), HOY)).toBeFalse();
    expect(esVencida(act({ vence: '2026-11-26' }), HOY)).toBeFalse();
  });

  it('filtra las abiertas', () => {
    const vencida = act({ id: 'v', vence: '2026-11-20' });
    const pronto = act({ id: 'p', vence: '2026-12-01' });
    const lejos = act({ id: 'l', vence: '2027-01-15' });
    const medible = act({ id: 'm', verificacion: 'automatica', vence: '2027-01-15' });
    const checklist = act({ id: 'c', origen: 'checklist', vence: '2027-01-15' });
    const todas = [vencida, pronto, lejos, medible, checklist];
    expect(filtrar(todas, 'todos', HOY).length).toBe(5);
    expect(filtrar(todas, 'por_vencer', HOY).map(a => a.id)).toEqual(['v', 'p']);
    expect(filtrar(todas, 'verificables', HOY).map(a => a.id)).toEqual(['m']);
    expect(filtrar(todas, 'cualitativos', HOY).map(a => a.id)).toEqual(['v', 'p', 'l', 'c']);
    expect(filtrar(todas, 'checklist', HOY).map(a => a.id)).toEqual(['c']);
  });

  it('resume: abiertos, vencidos y los cualitativos que esperan conversación', () => {
    const r = resumirCompromisos(
      [
        act({ vence: '2026-11-20' }), // cualitativa vencida → conversación
        act({ vence: '2026-11-30' }), // cualitativa por vencer → conversación
        act({ vence: '2026-11-20', metrica_canonica: 'contactabilidad' }), // medible vencida
        act({ vence: '2027-02-01' }), // lejos
      ],
      HOY,
    );
    expect(r).toEqual({ abiertos: 4, vencidos: 2, esperanConversacion: 2 });
  });

  it('ordena por fecha y deja al final las que no tienen', () => {
    const lista = ordenarAbiertas([
      act({ id: 'sin', vence: null }),
      act({ id: 'tarde', vence: '2026-12-20' }),
      act({ id: 'pronto', vence: '2026-11-20' }),
    ]);
    expect(lista.map(a => a.id)).toEqual(['pronto', 'tarde', 'sin']);
  });

  it('arma el subtítulo con proyecto, cliente y origen', () => {
    expect(subtitulo(act({ proyecto_nombre: 'Torre', cliente_nombre: 'Coral' }))).toBe('Torre · Coral · manual');
    expect(subtitulo(act({ origen: 'checklist', bloque: 'Material de venta' }))).toBe(
      'de checklist · bloque Material de venta',
    );
  });

  describe('edición', () => {
    const original = act({ evidencia_url: null, detalle: null });

    it('valida estado, fecha, rol y liga', () => {
      const f = formDesde(original);
      expect(validarCambios(f)).toBeNull();
      expect(validarCambios({ ...f, estatus: 'cancelada' })).not.toBeNull();
      expect(validarCambios({ ...f, vence: '' })).not.toBeNull();
      expect(validarCambios({ ...f, responsableRol: '' })).not.toBeNull();
      expect(validarCambios({ ...f, evidenciaUrl: 'x' })).toContain('https://');
    });

    it('solo manda lo que cambió', () => {
      const f = formDesde(original);
      expect(diferencias(original, f)).toEqual({});
      expect(diferencias(original, { ...f, estatus: 'cumplida', detalle: '  Listo  ' })).toEqual({
        estatus: 'cumplida',
        detalle: 'Listo',
      });
      expect(diferencias(original, { ...f, evidenciaUrl: '   ' })).toEqual({});
    });
  });
});
