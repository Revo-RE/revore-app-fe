import type { Actividad } from '../../datos/actividades.repo';
import type { CatalogoPorEvento, CatalogoRutina, InstanciaRutina, ProyectoMio } from '../../datos/rutina.repo';
import type { PerfilConsola } from '../../nucleo/tipos';
import {
  armarFilas,
  casillasBloqueadas,
  clientesDe,
  DISPARADORES,
  disparadorDe,
  esPorEvento,
  idsDeAgrupadas,
  diasMarcados,
  instanciasPorEvento,
  leerDias,
  letraDeHoy,
  MAX_QUE_PASO,
  motivoSoloLectura,
  nombreDeFila,
  proyectosPorCliente,
  puedeReabrir,
  resumir,
  tooltipProyectos,
  unidadDe,
  validarHecha,
  validarPorEvento,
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
    proyecto_ids: null,
    config_id: null,
    contraparte_nombre: null,
    fecha_objetivo: null,
    estatus: 'pendiente',
    dias: null,
    evidencia_url: null,
    sin_hallazgos: false,
    justificacion: null,
    motivo_salto: null,
    hecha_en: null,
    disparador: null,
    motivo_creacion: null,
    ocurrencia: 1,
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
    const derivada = { id: 'a1', instancia_id: 'i' } as Actividad;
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

  describe('reunión agrupada (varios proyectos en proyecto_ids)', () => {
    const agrupada = instancia({
      cliente_nombre: 'Inverti',
      proyecto_id: null,
      proyecto_nombre: 'TORRE MÉDICA ACUEDUCTO + XELOZIA',
      proyecto_ids: ['p-torre', 'p-xelozia'],
      config_id: 'cfg-1',
    });

    it('muestra el nombre de la reunión y, abajo, el cliente y cuántos proyectos cubre', () => {
      expect(unidadDe(agrupada)).toEqual({ titulo: 'TORRE MÉDICA ACUEDUCTO + XELOZIA', sub: 'Inverti · 2 proyectos' });
    });

    it('una fila de un solo proyecto sigue como antes', () => {
      const una = instancia({ cliente_nombre: 'Inverti', proyecto_id: 'p-a', proyecto_nombre: 'ACORDIA', proyecto_ids: ['p-a'] });
      expect(unidadDe(una)).toEqual({ titulo: 'ACORDIA', sub: 'Inverti' });
      expect(tooltipProyectos(una, new Map())).toBeNull();
    });

    it('el tooltip lista los proyectos por nombre; si falta alguno, lo dice', () => {
      const nombres = new Map([
        ['p-xelozia', 'XELOZIA'],
        ['p-torre', 'TORRE MÉDICA ACUEDUCTO'],
      ]);
      expect(tooltipProyectos(agrupada, nombres)).toBe('Proyectos: TORRE MÉDICA ACUEDUCTO, XELOZIA');
      expect(tooltipProyectos(agrupada, new Map([['p-torre', 'TORRE MÉDICA ACUEDUCTO']]))).toBe(
        'Proyectos: TORRE MÉDICA ACUEDUCTO y 1 más',
      );
      expect(tooltipProyectos(agrupada, new Map())).toBe('2 proyectos');
    });

    it('pide los nombres solo de las agrupadas, sin repetir', () => {
      const otra = instancia({ id: 'j', proyecto_ids: ['p-xelozia', 'p-b'] });
      expect(idsDeAgrupadas([agrupada, otra, instancia({ proyecto_ids: ['p-z'] })]).sort()).toEqual([
        'p-b',
        'p-torre',
        'p-xelozia',
      ]);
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

  describe('reabrir', () => {
    it('una hecha o una saltada, del dueño, en la semana en curso', () => {
      expect(puedeReabrir('hecha', true, '2026-S48', '2026-S48')).toBeTrue();
      expect(puedeReabrir('saltada', true, '2026-S48', '2026-S48')).toBeTrue();
    });

    it('no en semanas futuras ni pasadas, en ningún estado', () => {
      expect(puedeReabrir('hecha', true, '2026-S49', '2026-S48')).toBeFalse();
      expect(puedeReabrir('hecha', true, '2026-S47', '2026-S48')).toBeFalse();
      expect(puedeReabrir('saltada', true, '2026-S47', '2026-S48')).toBeFalse();
    });

    it('no si está pendiente, o no es del dueño, o no hay semana en curso', () => {
      expect(puedeReabrir('pendiente', true, '2026-S48', '2026-S48')).toBeFalse();
      expect(puedeReabrir('hecha', false, '2026-S48', '2026-S48')).toBeFalse();
      expect(puedeReabrir('hecha', true, '2026-S48', null)).toBeFalse();
    });
  });

  describe('formularios', () => {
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
  });

  describe('por evento (mini-sesiones)', () => {
    function porEvento(id: string, orden: number, parcial: Partial<CatalogoPorEvento> = {}): CatalogoPorEvento {
      return {
        id,
        nombre: id,
        cadencia: 'por_evento',
        unidad: 'proyecto',
        notas: null,
        orden,
        vigente_desde: null,
        para_todos: true,
        ...parcial,
      };
    }

    function proyecto(cliente: string | null, id: string, nombre: string): ProyectoMio {
      return { cliente_nombre: cliente, proyecto_id: id, proyecto_nombre: nombre } as ProyectoMio;
    }

    it('disparadores: bandera roja y crisis con atención; los demás neutros', () => {
      expect(DISPARADORES.map(d => d.etiqueta)).toEqual([
        'Bandera roja',
        'Pedido fuera de rutina',
        'Evento de mercado',
        'Crisis',
        'Otro',
      ]);
      expect(DISPARADORES.filter(d => d.atencion).map(d => d.valor)).toEqual(['bandera_roja', 'crisis']);
      expect(disparadorDe('crisis')?.etiqueta).toBe('Crisis');
      expect(disparadorDe('evento_de_mercado')?.atencion).toBeFalse();
    });

    it('disparador: nada en las generadas; un valor desconocido sale tal cual y neutro', () => {
      expect(disparadorDe(null)).toBeNull();
      expect(disparadorDe(undefined)).toBeNull();
      expect(disparadorDe('  ')).toBeNull();
      expect(disparadorDe('auditoria')).toEqual({ valor: 'auditoria', etiqueta: 'auditoria', atencion: false });
    });

    it('cadencia por evento, con o sin acentos y espacios', () => {
      expect(esPorEvento('por_evento')).toBeTrue();
      expect(esPorEvento('Por evento')).toBeTrue();
      expect(esPorEvento('por-evento')).toBeTrue();
      expect(esPorEvento('semanal')).toBeFalse();
      expect(esPorEvento(null)).toBeFalse();
    });

    it('instancias que aplican: por evento, vigentes y para todos o asignadas; en orden', () => {
      const catalogo = [
        porEvento('asignada', 3, { para_todos: false }),
        porEvento('otra-csa', 4, { para_todos: false }),
        porEvento('todos', 1),
        porEvento('semanal', 0, { cadencia: 'semanal' }),
        porEvento('futura', 2, { vigente_desde: '2026-S51' }),
        porEvento('ya-vigente', 5, { vigente_desde: '2026-S50' }),
      ];
      expect(instanciasPorEvento(catalogo, ['asignada'], '2026-S50').map(c => c.id)).toEqual([
        'todos',
        'asignada',
        'ya-vigente',
      ]);
      expect(instanciasPorEvento(catalogo, [], '2026-S51').map(c => c.id)).toEqual(['todos', 'futura', 'ya-vigente']);
      expect(instanciasPorEvento(catalogo, ['asignada'], null)).toEqual([]);
    });

    it('proyectos agrupados por cliente, sin repetir y por nombre', () => {
      const grupos = proyectosPorCliente([
        proyecto('Grupo San Carlos', 'p2', 'Torre Norte'),
        proyecto('Grupo San Carlos', 'p1', 'INFORMACION GENERAL'),
        proyecto('Grupo San Carlos', 'p1', 'INFORMACION GENERAL'),
        proyecto('Alfa', 'p3', 'Lomas'),
        proyecto(null, 'p4', 'Suelto'),
      ]);
      expect(grupos).toEqual([
        { cliente: 'Alfa', proyectos: [{ id: 'p3', nombre: 'Lomas' }] },
        {
          cliente: 'Grupo San Carlos',
          proyectos: [
            { id: 'p1', nombre: 'INFORMACION GENERAL' },
            { id: 'p2', nombre: 'Torre Norte' },
          ],
        },
        { cliente: 'Sin cliente', proyectos: [{ id: 'p4', nombre: 'Suelto' }] },
      ]);
    });

    it('clientes distintos, por nombre', () => {
      expect(
        clientesDe([
          proyecto('Grupo San Carlos', 'p1', 'A'),
          proyecto('Alfa', 'p2', 'B'),
          proyecto('Grupo San Carlos', 'p3', 'C'),
          proyecto(null, 'p4', 'D'),
        ]),
      ).toEqual(['Alfa', 'Grupo San Carlos']);
    });

    it('validación del diálogo según la unidad', () => {
      const base = { disparador: 'crisis', proyectoId: 'p1', clienteNombre: 'Alfa', quePaso: 'Renunció el gerente' };
      expect(validarPorEvento({ ...base, disparador: '' }, 'proyecto')).toBe('Elige qué la provocó.');
      expect(validarPorEvento({ ...base, disparador: 'inventado' }, 'csa')).toBe('Elige qué la provocó.');
      expect(validarPorEvento({ ...base, proyectoId: '' }, 'proyecto')).toBe('Elige el proyecto.');
      expect(validarPorEvento({ ...base, proyectoId: '' }, 'cliente')).toBeNull();
      expect(validarPorEvento({ ...base, clienteNombre: '' }, 'cliente')).toBe('Elige el cliente.');
      expect(validarPorEvento({ ...base, proyectoId: '', clienteNombre: '' }, 'csa')).toBeNull();
      expect(validarPorEvento({ ...base, quePaso: '   ' }, 'proyecto')).toBe('Escribe qué pasó.');
      expect(validarPorEvento({ ...base, quePaso: 'x'.repeat(MAX_QUE_PASO) }, 'proyecto')).toBeNull();
      expect(validarPorEvento({ ...base, quePaso: 'x'.repeat(MAX_QUE_PASO + 1) }, 'proyecto')).toBe(
        '«¿Qué pasó?» admite hasta 500 caracteres.',
      );
    });

    it('la segunda del mismo proyecto lleva "(2)" y va después de la primera', () => {
      expect(nombreDeFila('Mini-sesión', 1)).toBe('Mini-sesión');
      expect(nombreDeFila('Mini-sesión', null)).toBe('Mini-sesión');
      expect(nombreDeFila('Mini-sesión', 2)).toBe('Mini-sesión (2)');

      const cat = { ...catalogo('mini', 9), unidad: 'proyecto' };
      const filas = armarFilas(
        [
          instancia({ id: 'b', catalogo_id: 'mini', proyecto_id: 'p1', proyecto_nombre: 'Torre', ocurrencia: 2 }),
          instancia({ id: 'a', catalogo_id: 'mini', proyecto_id: 'p1', proyecto_nombre: 'Torre', ocurrencia: 1 }),
        ],
        [cat],
        [],
      );
      expect(filas.map(f => f.instancia.id)).toEqual(['a', 'b']);
    });
  });
});
