import type { ActividadDerivada } from '../../datos/actividades.repo';
import type { CatalogoRutina, InstanciaRutina } from '../../datos/rutina.repo';
import type { PerfilConsola } from '../../nucleo/tipos';
import {
  armarFilas,
  casillasBloqueadas,
  csasVisibles,
  diasMarcados,
  esUrlValida,
  leerDias,
  letraDeHoy,
  motivoSoloLectura,
  resumir,
  tituloFinal,
  unidadDe,
  validarDerivada,
  validarHecha,
  validarSalto,
} from './rutina.logica';

function instancia(parcial: Partial<InstanciaRutina>): InstanciaRutina {
  return {
    id: 'i',
    catalogo_id: 'c',
    semana: '2026-S48',
    csa_nombre: 'PRUEBA',
    cliente_nombre: null,
    proyecto_id: null,
    proyecto_nombre: null,
    contraparte_nombre: null,
    fecha_objetivo: null,
    estatus: 'pendiente',
    dias: null,
    evidencia_url: null,
    sin_hallazgos: false,
    justificacion: null,
    motivo_salto: null,
    hecha_en: null,
    ...parcial,
  };
}

function catalogo(id: string, orden: number): CatalogoRutina {
  return {
    id,
    clave: id,
    nombre: id,
    cadencia: 'semanal',
    unidad: 'portafolio',
    dia_sugerido: null,
    requiere_evidencia: true,
    orden,
    notas: null,
  };
}

const perfilCsa: PerfilConsola = {
  id: 'u',
  correo: 'x@revore.mx',
  nombre: 'Prueba',
  rol: 'csa',
  csa_nombre: 'PRUEBA',
  activo: true,
};

describe('consolas · rutina (lógica)', () => {
  it('lee las casillas de la rutina diaria', () => {
    expect(leerDias({ L: true, M: false, X: true })).toEqual({ L: true, M: false, X: true, J: false, V: false });
    expect(leerDias(null)).toEqual({ L: false, M: false, X: false, J: false, V: false });
    expect(leerDias({ L: 'true' })).toEqual({ L: false, M: false, X: false, J: false, V: false });
  });

  it('cuenta las casillas marcadas', () => {
    expect(diasMarcados(leerDias({ L: true, X: true }))).toBe(2);
    expect(diasMarcados(leerDias(null))).toBe(0);
  });

  it('las casillas siguen editables con la instancia hecha; solo una saltada las fija', () => {
    expect(casillasBloqueadas('pendiente')).toBeFalse();
    expect(casillasBloqueadas('hecha')).toBeFalse();
    expect(casillasBloqueadas('saltada')).toBeTrue();
  });

  it('ubica el día de hoy solo de lunes a viernes de esa semana', () => {
    expect(letraDeHoy('2026-S48', '2026-11-23')).toBe('L');
    expect(letraDeHoy('2026-S48', '2026-11-25')).toBe('X');
    expect(letraDeHoy('2026-S48', '2026-11-27')).toBe('V');
    expect(letraDeHoy('2026-S48', '2026-11-28')).toBeNull();
    expect(letraDeHoy('2026-S47', '2026-11-25')).toBeNull();
  });

  it('ordena cartera, cliente y proyecto, y dentro por el orden del catálogo', () => {
    const filas = armarFilas(
      [
        instancia({ id: 'p', catalogo_id: 'a', cliente_nombre: 'Altiva', proyecto_nombre: 'Torre' }),
        instancia({ id: 'c', catalogo_id: 'a', cliente_nombre: 'Altiva' }),
        instancia({ id: 'cartera2', catalogo_id: 'b' }),
        instancia({ id: 'cartera1', catalogo_id: 'a' }),
      ],
      [catalogo('a', 1), catalogo('b', 2)],
      [],
    );
    expect(filas.map(f => f.instancia.id)).toEqual(['cartera1', 'cartera2', 'c', 'p']);
  });

  it('cruza el catálogo y las actividades derivadas por instancia', () => {
    const derivada = { id: 'a1', instancia_id: 'i' } as ActividadDerivada;
    const [fila] = armarFilas([instancia({})], [catalogo('c', 1)], [derivada]);
    expect(fila.catalogo?.id).toBe('c');
    expect(fila.derivadas).toEqual([derivada]);
  });

  it('muestra la unidad: proyecto, cliente o portafolio', () => {
    expect(unidadDe(instancia({}))).toEqual({ titulo: 'Portafolio', sub: null });
    expect(unidadDe(instancia({ cliente_nombre: 'Altiva' }))).toEqual({ titulo: 'Altiva', sub: null });
    expect(unidadDe(instancia({ cliente_nombre: 'Altiva', proyecto_nombre: 'Torre' }))).toEqual({
      titulo: 'Torre',
      sub: 'Altiva',
    });
  });

  it('resume el cumplimiento: hechas entre total, y cuenta «sin hallazgos»', () => {
    const filas = armarFilas(
      [
        instancia({ id: '1', estatus: 'hecha' }),
        instancia({ id: '2', estatus: 'hecha', sin_hallazgos: true }),
        instancia({ id: '3', estatus: 'saltada' }),
      ],
      [],
      [],
    );
    expect(resumir(filas)).toEqual({ total: 3, hechas: 2, saltadas: 1, pendientes: 0, sinHallazgos: 1, cumplimiento: 67 });
    expect(resumir([]).cumplimiento).toBe(0);
  });

  describe('quién puede escribir', () => {
    it('el CSA dueño, en la semana en curso o futura', () => {
      expect(motivoSoloLectura(perfilCsa, 'PRUEBA', '2026-S48', '2026-S48')).toBeNull();
      expect(motivoSoloLectura(perfilCsa, 'PRUEBA', '2026-S49', '2026-S48')).toBeNull();
    });

    it('semanas pasadas: selladas', () => {
      expect(motivoSoloLectura(perfilCsa, 'PRUEBA', '2026-S47', '2026-S48')).toBe('semana_sellada');
    });

    it('la rutina de otro CSA, o un director: solo lectura', () => {
      expect(motivoSoloLectura(perfilCsa, 'Gina', '2026-S48', '2026-S48')).toBe('otro_csa');
      expect(motivoSoloLectura({ ...perfilCsa, rol: 'director' }, 'PRUEBA', '2026-S48', '2026-S48')).toBe('otro_csa');
    });

    it('sin semana en curso no se escribe', () => {
      expect(motivoSoloLectura(perfilCsa, 'PRUEBA', '2026-S48', null)).toBe('sin_semana');
    });
  });

  it('el director no ve al CSA de prueba salvo que lo pida', () => {
    expect(csasVisibles(['Gina', 'PRUEBA'], false)).toEqual(['Gina']);
    expect(csasVisibles(['Gina', 'PRUEBA'], true)).toEqual(['Gina', 'PRUEBA']);
  });

  describe('formularios', () => {
    it('solo acepta ligas https', () => {
      expect(esUrlValida('https://drive.google.com/x')).toBeTrue();
      expect(esUrlValida('http://x.com')).toBeFalse();
      expect(esUrlValida('drive.google.com/x')).toBeFalse();
    });

    it('hecha con evidencia pide la liga', () => {
      expect(validarHecha({ modo: 'evidencia', evidenciaUrl: '', justificacion: '' })).toContain('liga');
      expect(validarHecha({ modo: 'evidencia', evidenciaUrl: 'x', justificacion: '' })).toContain('https://');
      expect(validarHecha({ modo: 'evidencia', evidenciaUrl: 'https://x.com/r', justificacion: '' })).toBeNull();
    });

    it('hecha sin hallazgos pide justificación; la liga es opcional', () => {
      expect(validarHecha({ modo: 'sin_hallazgos', evidenciaUrl: '', justificacion: '  ' })).toContain('justificación');
      expect(validarHecha({ modo: 'sin_hallazgos', evidenciaUrl: '', justificacion: 'Sin juntas' })).toBeNull();
      expect(validarHecha({ modo: 'sin_hallazgos', evidenciaUrl: 'x', justificacion: 'Sin juntas' })).toContain('https://');
    });

    it('saltar pide motivo', () => {
      expect(validarSalto(' ')).not.toBeNull();
      expect(validarSalto('La agencia canceló')).toBeNull();
    });

    it('la actividad derivada pide los cuatro elementos', () => {
      const completa = { titulo: 'Llamar a 50 leads', metricaExito: '50 llamadas', responsableRol: 'asesor', vence: '2026-11-27' };
      expect(validarDerivada(completa)).toBeNull();
      expect(validarDerivada({ ...completa, titulo: '' })).not.toBeNull();
      expect(validarDerivada({ ...completa, responsableRol: '' })).not.toBeNull();
      expect(validarDerivada({ ...completa, vence: '' })).not.toBeNull();
      expect(validarDerivada({ ...completa, metricaExito: '' })).not.toBeNull();
    });

    it('el título de prueba siempre lleva [PRUEBA], sin duplicarlo', () => {
      expect(tituloFinal('Llamar', true)).toBe('[PRUEBA] Llamar');
      expect(tituloFinal('[PRUEBA] Llamar', true)).toBe('[PRUEBA] Llamar');
      expect(tituloFinal(' Llamar ', false)).toBe('Llamar');
    });
  });
});
