import type { Actividad } from '../../datos/actividades.repo';
import type { Cartera } from '../../nucleo/cartera';
import {
  FILTROS_POR_OMISION,
  alternarEstado,
  aplicarAtajo,
  atajoActivo,
  clienteProyecto,
  columnasDeUbicacion,
  contarTarjetas,
  diasHasta,
  diferencias,
  esVencida,
  estadosCerradosPedidos,
  etiquetaEstados,
  filtrarAbiertas,
  filtrosDesdeParametros,
  formDesde,
  opcionesDeFiltro,
  opcionesUbicacion,
  ordenarAbiertas,
  parametrosDesdeFiltros,
  proyectoDeRutina,
  sonPorOmision,
  subtitulo,
  textoVence,
  validarCambios,
  valorUbicacion,
  type FiltrosCompromisos,
} from './compromisos.logica';

const HOY = '2026-12-02';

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
    actualizado_en: '2026-12-02T00:00:00Z',
    responsable: null,
    instancia: null,
    ...parcial,
  };
}

function params(obj: Record<string, string>) {
  return { get: (k: string) => obj[k] ?? null };
}

const cartera: Cartera = {
  proyectos: [
    { proyectoId: 'p1', proyectoNombre: 'CELESTIA', clienteNombre: 'Grupo San Carlos' },
    { proyectoId: 'p2', proyectoNombre: 'INFORMACION GENERAL', clienteNombre: 'Grupo San Carlos' },
  ],
  clientes: ['Grupo San Carlos', 'Tao'],
};

describe('consolas · compromisos (lógica)', () => {
  describe('fechas', () => {
    it('cuenta días de calendario hasta el vencimiento', () => {
      expect(diasHasta('2026-12-02', HOY)).toBe(0);
      expect(diasHasta('2026-11-28', HOY)).toBe(-4);
      expect(diasHasta(null, HOY)).toBeNull();
    });

    it('escribe el vencimiento en palabras', () => {
      expect(textoVence('2026-12-02', HOY)).toBe('hoy');
      expect(textoVence('2026-12-03', HOY)).toBe('mañana');
      expect(textoVence('2026-12-01', HOY)).toBe('ayer');
      expect(textoVence('2026-11-28', HOY)).toBe('hace 4 días');
    });

    it('vencida = abierta con fecha anterior a hoy', () => {
      expect(esVencida(act({ vence: '2026-12-01' }), HOY)).toBeTrue();
      expect(esVencida(act({ vence: '2026-12-02' }), HOY)).toBeFalse();
      expect(esVencida(act({ vence: '2026-12-01', estatus: 'cumplida' }), HOY)).toBeFalse();
    });

    it('ordena por fecha y deja al final las que no tienen', () => {
      const lista = ordenarAbiertas([act({ id: 'sin', vence: null }), act({ id: 'tarde', vence: '2026-12-20' }), act({ id: 'pronto', vence: '2026-11-20' })]);
      expect(lista.map(a => a.id)).toEqual(['pronto', 'tarde', 'sin']);
    });
  });

  describe('filtros en la URL', () => {
    it('sin parámetros: Pendiente + En proceso', () => {
      expect(filtrosDesdeParametros(params({}))).toEqual(FILTROS_POR_OMISION);
      expect(sonPorOmision(filtrosDesdeParametros(params({})))).toBeTrue();
    });

    it('lee estado, rol, persona, proyecto y vencidos', () => {
      const f = filtrosDesdeParametros(params({ estado: 'cumplida,no_cumplida', rol: 'gerente', persona: 'sin', proyecto: 'p1', vencidos: '1' }));
      expect(f).toEqual({ estados: ['cumplida', 'no_cumplida'], rol: 'gerente', persona: 'sin', proyecto: 'p1', soloVencidos: true });
      expect(sonPorOmision(f)).toBeFalse();
    });

    it('ignora valores inválidos y entiende "todos"', () => {
      expect(filtrosDesdeParametros(params({ estado: 'cancelada', rol: 'jefe' })).estados).toEqual(['pendiente', 'en_proceso']);
      expect(filtrosDesdeParametros(params({ rol: 'jefe' })).rol).toBeNull();
      expect(filtrosDesdeParametros(params({ estado: 'todos' })).estados).toEqual([]);
    });

    it('ida y vuelta por la URL da lo mismo', () => {
      const f: FiltrosCompromisos = { estados: ['en_proceso', 'cumplida'], rol: 'agencia', persona: 'r1', proyecto: 'sin', soloVencidos: true };
      expect(filtrosDesdeParametros(params(parametrosDesdeFiltros(f) as Record<string, string>))).toEqual(f);
      expect(parametrosDesdeFiltros(FILTROS_POR_OMISION)).toEqual({ estado: null, rol: null, persona: null, proyecto: null, vencidos: null });
      expect(parametrosDesdeFiltros({ ...FILTROS_POR_OMISION, estados: [] })['estado']).toBe('todos');
    });

    it('marcar y desmarcar estados; ninguno = todos', () => {
      let f = alternarEstado(FILTROS_POR_OMISION, 'cumplida', true);
      expect(f.estados).toEqual(['pendiente', 'en_proceso', 'cumplida']);
      f = alternarEstado(alternarEstado(alternarEstado(f, 'pendiente', false), 'en_proceso', false), 'cumplida', false);
      expect(f.estados).toEqual([]);
      expect(etiquetaEstados(f)).toBe('Todos');
      expect(etiquetaEstados(FILTROS_POR_OMISION)).toBe('Pendiente, En proceso');
      expect(estadosCerradosPedidos(f)).toEqual(['cumplida', 'no_cumplida']);
      expect(estadosCerradosPedidos(FILTROS_POR_OMISION)).toEqual([]);
    });
  });

  describe('lista y tarjetas', () => {
    const lista = [
      act({ id: 'agencia-vencida', responsable_rol: 'agencia', vence: '2026-11-30' }),
      act({ id: 'gerente-luis', responsable_rol: 'gerente', responsable_id: 'r1', proyecto_id: 'p1', estatus: 'en_proceso' }),
      act({ id: 'suelta', responsable_rol: 'gerente', vence: '2026-11-29' }),
    ];

    it('filtra por estado, rol, persona, proyecto y solo vencidos (todo con Y)', () => {
      const ids = (f: Partial<FiltrosCompromisos>) => filtrarAbiertas(lista, { ...FILTROS_POR_OMISION, ...f }, HOY).map(a => a.id);
      expect(ids({})).toEqual(['agencia-vencida', 'gerente-luis', 'suelta']);
      expect(ids({ rol: 'agencia' })).toEqual(['agencia-vencida']);
      expect(ids({ persona: 'r1' })).toEqual(['gerente-luis']);
      expect(ids({ persona: 'sin' })).toEqual(['agencia-vencida', 'suelta']);
      expect(ids({ proyecto: 'sin' })).toEqual(['agencia-vencida', 'suelta']);
      expect(ids({ soloVencidos: true })).toEqual(['agencia-vencida', 'suelta']);
      expect(ids({ soloVencidos: true, rol: 'gerente' })).toEqual(['suelta']);
      expect(ids({ estados: ['en_proceso'] })).toEqual(['gerente-luis']);
      expect(ids({ estados: ['cumplida'] })).toEqual([]);
    });

    it('las tarjetas respetan rol, persona y proyecto, pero no el estado ni "solo vencidos"', () => {
      expect(contarTarjetas(lista, FILTROS_POR_OMISION, HOY)).toEqual({ abiertos: 3, vencidos: 2 });
      expect(contarTarjetas(lista, { ...FILTROS_POR_OMISION, rol: 'agencia' }, HOY)).toEqual({ abiertos: 1, vencidos: 1 });
      expect(contarTarjetas(lista, { ...FILTROS_POR_OMISION, estados: ['cumplida'], soloVencidos: true }, HOY)).toEqual({ abiertos: 3, vencidos: 2 });
    });

    it('atajos de las tarjetas', () => {
      const conRol = { ...FILTROS_POR_OMISION, rol: 'agencia' };
      expect(aplicarAtajo(conRol, 'vencidos')).toEqual({ ...conRol, soloVencidos: true });
      expect(aplicarAtajo(conRol, 'cumplidos')).toEqual({ ...conRol, estados: ['cumplida'] });
      expect(aplicarAtajo({ ...conRol, soloVencidos: true }, 'abiertos')).toEqual(conRol);
      expect(atajoActivo(FILTROS_POR_OMISION)).toBe('abiertos');
      expect(atajoActivo(aplicarAtajo(conRol, 'vencidos'))).toBe('vencidos');
      expect(atajoActivo(aplicarAtajo(conRol, 'cumplidos'))).toBe('cumplidos');
      expect(atajoActivo({ ...FILTROS_POR_OMISION, estados: [] })).toBeNull();
    });

    it('opciones de persona y proyecto: solo lo que existe, en orden alfabético', () => {
      const o = opcionesDeFiltro([
        { proyecto_id: 'p2', proyecto_nombre: 'INFORMACION GENERAL', responsable_id: 'r2', responsable: { nombre: 'Zoe', organizacion: null } },
        { proyecto_id: 'p1', proyecto_nombre: 'CELESTIA', responsable_id: 'r1', responsable: { nombre: 'Ana', organizacion: 'Nodo' } },
        { proyecto_id: 'p1', proyecto_nombre: 'CELESTIA', responsable_id: null, responsable: null },
      ]);
      expect(o.personas).toEqual([
        { valor: 'r1', etiqueta: 'Ana — Nodo' },
        { valor: 'r2', etiqueta: 'Zoe' },
      ]);
      expect(o.proyectos).toEqual([
        { valor: 'p1', etiqueta: 'CELESTIA' },
        { valor: 'p2', etiqueta: 'INFORMACION GENERAL' },
      ]);
    });
  });

  describe('cliente y proyecto', () => {
    it('la fila muestra "Cliente · Proyecto", solo el cliente, o "—"', () => {
      expect(clienteProyecto(act({ cliente_nombre: 'Grupo San Carlos', proyecto_nombre: 'CELESTIA' }))).toBe('Grupo San Carlos · CELESTIA');
      expect(clienteProyecto(act({ cliente_nombre: 'Tao' }))).toBe('Tao');
      expect(clienteProyecto(act({}))).toBe('—');
      expect(subtitulo(act({ origen: 'junta' }))).toBe('de junta');
    });

    it('opciones agrupadas por cliente, con "todo el cliente" primero', () => {
      const { grupos, fuera } = opcionesUbicacion(cartera, act({}));
      expect(grupos.map(g => g.cliente)).toEqual(['Grupo San Carlos', 'Tao']);
      expect(grupos[0].opciones.map(o => o.etiqueta)).toEqual(['Grupo San Carlos — todo el cliente', 'CELESTIA', 'INFORMACION GENERAL']);
      expect(grupos[1].opciones.map(o => o.etiqueta)).toEqual(['Tao — todo el cliente']);
      expect(fuera).toBeNull();
    });

    it('lo que está fuera de la cartera se muestra aparte y se conserva al guardar', () => {
      const vieja = act({ proyecto_id: 'p9', proyecto_nombre: 'Torre Vieja', cliente_nombre: 'Otro' });
      const { fuera } = opcionesUbicacion(cartera, vieja);
      expect(fuera).toEqual({ valor: 'p:p9', etiqueta: 'Otro · Torre Vieja (fuera de tu cartera)' });
      expect(columnasDeUbicacion('p:p9', cartera, vieja)).toEqual({ cliente_nombre: 'Otro', proyecto_id: 'p9', proyecto_nombre: 'Torre Vieja' });
    });

    it('las tres columnas van juntas', () => {
      const a = act({});
      expect(columnasDeUbicacion('p:p2', cartera, a)).toEqual({ cliente_nombre: 'Grupo San Carlos', proyecto_id: 'p2', proyecto_nombre: 'INFORMACION GENERAL' });
      expect(columnasDeUbicacion('c:Tao', cartera, a)).toEqual({ cliente_nombre: 'Tao', proyecto_id: null, proyecto_nombre: null });
      expect(columnasDeUbicacion('ninguno', cartera, a)).toEqual({ cliente_nombre: null, proyecto_id: null, proyecto_nombre: null });
      expect(valorUbicacion(act({ proyecto_id: 'p1', cliente_nombre: 'Grupo San Carlos' }))).toBe('p:p1');
      expect(valorUbicacion(act({ cliente_nombre: 'Tao' }))).toBe('c:Tao');
      expect(valorUbicacion(a)).toBe('ninguno');
    });

    it('una derivada de una instancia con proyecto no cambia de proyecto', () => {
      const derivada = act({
        instancia_id: 'i1',
        proyecto_id: 'p2',
        instancia: { proyecto_id: 'p2', proyecto_nombre: 'INFORMACION GENERAL', proyecto_ids: null },
      });
      expect(proyectoDeRutina(derivada)).toBe('INFORMACION GENERAL');
      expect(proyectoDeRutina(act({ instancia: { proyecto_id: null, proyecto_nombre: null, proyecto_ids: null } }))).toBeNull();
      // Reunión agrupada: no fija proyecto (la actividad elige uno de los que cubre, o ninguno).
      const deAgrupada = act({
        instancia_id: 'i2',
        instancia: { proyecto_id: 'p1', proyecto_nombre: 'Gran Ciudad', proyecto_ids: ['p1', 'p2'] },
      });
      expect(proyectoDeRutina(deAgrupada)).toBeNull();
      expect(diferencias(derivada, { ...formDesde(derivada), ubicacion: 'ninguno' }, cartera)).toEqual({});
    });
  });

  describe('edición', () => {
    const original = act({});

    it('valida estado, fecha, rol y liga', () => {
      const f = formDesde(original);
      expect(validarCambios(f)).toBeNull();
      expect(validarCambios({ ...f, estatus: 'cancelada' })).not.toBeNull();
      expect(validarCambios({ ...f, vence: '' })).not.toBeNull();
      expect(validarCambios({ ...f, evidenciaUrl: 'x' })).toContain('https://');
    });

    it('solo manda lo que cambió; cliente y proyecto, los tres juntos', () => {
      const f = formDesde(original);
      expect(diferencias(original, f, cartera)).toEqual({});
      expect(diferencias(original, { ...f, estatus: 'cumplida', detalle: '  Listo  ' }, cartera)).toEqual({ estatus: 'cumplida', detalle: 'Listo' });
      expect(diferencias(original, { ...f, ubicacion: 'p:p1' }, cartera)).toEqual({
        cliente_nombre: 'Grupo San Carlos',
        proyecto_id: 'p1',
        proyecto_nombre: 'CELESTIA',
      });
    });
  });
});
