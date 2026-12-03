import type { ElementoCatalogo, FilaPlan, ReglaConfig } from '../../datos/configuracion.repo';
import { leerResultadoGuardar } from '../../datos/configuracion.repo';
import type { FilaDirectorio } from '../../datos/usuarios.repo';
import {
  ESTANDAR,
  altaDe,
  armarFilasCatalogo,
  armarTarjetas,
  borradorDesdeReglas,
  cadenciaPorOmision,
  cadenciasDeCliente,
  cadenciasDeReunion,
  cadenciasDeUnidad,
  combinaciones,
  csaElegido,
  csasConfigurables,
  destinosDeQuitar,
  encabezadoCadencia,
  estaQuitada,
  etiquetaChip,
  etiquetaOrigen,
  etiquetaUnidadTabla,
  lineaHistorial,
  motivoNoSeGenera,
  nombreAutomatico,
  opcionesCadencia,
  opcionesDeFila,
  otrosElementosPorProyecto,
  retiradas,
  reunionesDeCadencia,
  reunionesDesdeBorrador,
  reunionesParaQuitar,
  semanasDeVistaPrevia,
  siguenConSuReunion,
  unidadesDe,
  usadosFueraDe,
  validarBorrador,
  validarInstancia,
  valorCadencia,
  type BorradorReuniones,
  type ContextoHistorial,
} from './configuracion.logica';

function elemento(parcial: Partial<ElementoCatalogo>): ElementoCatalogo {
  return {
    id: 'cat-x',
    nombre: 'Elemento',
    cadencia: 'semanal',
    unidad: 'proyecto',
    orden: 1,
    activo: true,
    dia_sugerido: null,
    notas: null,
    ...parcial,
  };
}

function fila(parcial: Partial<FilaPlan>): FilaPlan {
  return {
    semana: '2026-S50',
    catalogo_id: 'cat-pre',
    clave: 'pre-junta',
    nombre: 'Pre-junta',
    orden: 10,
    unidad: 'proyecto',
    cadencia_catalogo: 'semanal',
    dia_sugerido: 'lun',
    desarrollador_id: 'dev-gc',
    cliente_nombre: 'Gran Ciudad',
    proyecto_id: null,
    etiqueta: 'Gran Ciudad',
    proyecto_ids: ['p1', 'p2', 'p3', 'p4'],
    proyecto_nombres: ['A', 'B', 'C', 'D'],
    origen: 'estandar',
    config_id: null,
    cadencia: 'semanal',
    se_genera: true,
    configurado_por: null,
    configurado_en: null,
    motivo: null,
    desde_semana: null,
    ...parcial,
  };
}

function regla(parcial: Partial<ReglaConfig>): ReglaConfig {
  return {
    id: 'r1',
    usuario_id: 'u-enrique',
    catalogo_id: 'cat-pre',
    desarrollador_id: 'dev-gc',
    proyecto_ids: null,
    etiqueta: null,
    cadencia: 'semanal',
    desde_semana: '2026-S50',
    motivo: null,
    activo: true,
    creado_por: 'Axel (script)',
    creado_en: '2026-12-03T18:00:00Z',
    baja_por: null,
    baja_en: null,
    baja_motivo: null,
    ...parcial,
  };
}

const inverti = [
  { id: 'p-acordia', nombre: 'ACORDIA' },
  { id: 'p-medica', nombre: 'MEDICA COUNTRY' },
  { id: 'p-torre', nombre: 'TORRE MÉDICA ACUEDUCTO' },
  { id: 'p-xelozia', nombre: 'XELOZIA' },
];

describe('consolas · configuración (lógica)', () => {
  describe('CSAs y semanas', () => {
    it('solo CSAs activos, por nombre, con PRUEBA al final', () => {
      const directorio: FilaDirectorio[] = [
        { id: '1', nombre: 'Axel', rol: 'csa', csa_nombre: 'PRUEBA', activo: true },
        { id: '2', nombre: 'Gina', rol: 'csa', csa_nombre: 'Gina', activo: true },
        { id: '3', nombre: 'Pancho', rol: 'director', csa_nombre: null, activo: true },
        { id: '4', nombre: 'Enrique', rol: 'csa', csa_nombre: 'Enrique', activo: true },
        { id: '5', nombre: 'Ex', rol: 'csa', csa_nombre: 'Ex', activo: false },
      ];
      const csas = csasConfigurables(directorio);
      expect(csas.map(c => c.csaNombre)).toEqual(['Enrique', 'Gina', 'PRUEBA']);
      expect(csaElegido(csas, null)?.csaNombre).toBe('Enrique');
      expect(csaElegido(csas, 'Gina')?.id).toBe('2');
      expect(csaElegido(csas, 'PRUEBA')?.id).toBe('1');
      expect(csaElegido(csas, 'Nadie')?.csaNombre).toBe('Enrique');
    });

    it('vista previa: la próxima semana y las 3 siguientes', () => {
      expect(semanasDeVistaPrevia('2026-S49')).toEqual(['2026-S50', '2026-S51', '2026-S52', '2026-S53']);
      expect(semanasDeVistaPrevia('2026-S53')[0]).toBe('2027-S01');
    });

    it('el chip cuenta las filas que se generan', () => {
      const plan = [fila({}), fila({ se_genera: false }), fila({})];
      expect(etiquetaChip('2026-S50', plan)).toBe('S50 · 2 filas');
      expect(etiquetaChip('2026-S50', [fila({})])).toBe('S50 · 1 fila');
      expect(etiquetaChip('2026-S50', undefined)).toBe('S50');
    });
  });

  describe('cadencias', () => {
    it('diaria: L–V (estándar) o no se genera', () => {
      expect(opcionesCadencia('diaria').map(o => o.etiqueta)).toEqual(['L–V (estándar)', 'No se genera']);
    });

    it('mensual: Mensual (estándar) o no se genera', () => {
      expect(opcionesCadencia('mensual').map(o => o.etiqueta)).toEqual(['Mensual (estándar)', 'No se genera']);
    });

    it('las demás: estándar con la etiqueta del catálogo y las cuatro cadencias', () => {
      expect(opcionesCadencia('semanal').map(o => o.etiqueta)).toEqual([
        'Estándar (Semanal)',
        'Semanal',
        'Cada 2 semanas',
        'Mensual (1.ª semana del mes)',
        'No se genera',
      ]);
      expect(opcionesCadencia('segun_contrato', 'quincenal')[0].etiqueta).toBe('Estándar (Según contrato: cada 2 semanas)');
      expect(opcionesCadencia('según contrato')[0].etiqueta).toBe('Estándar (Según contrato)');
    });

    it('"Estándar" guarda []; lo demás, [{ cadencia }]', () => {
      expect(reunionesDeCadencia(ESTANDAR)).toEqual([]);
      expect(reunionesDeCadencia('quincenal')).toEqual([{ cadencia: 'quincenal' }]);
    });

    it('el valor actual del select sale del origen', () => {
      expect(valorCadencia({ origen: 'estandar', cadencia: 'semanal' })).toBe(ESTANDAR);
      expect(valorCadencia({ origen: 'configurado', cadencia: 'quincenal' })).toBe('quincenal');
    });

    it('una regla que no está entre las opciones (p. ej. de un script) se agrega para no perderla', () => {
      const opciones = opcionesDeFila({ origen: 'configurado', cadencia: 'semanal', cadencia_catalogo: 'diaria' });
      expect(opciones.map(o => o.valor)).toEqual([ESTANDAR, 'semanal', 'no_se_genera']);
    });

    it('encabezado de la tarjeta', () => {
      expect(encabezadoCadencia('semanal', 'mar–jue')).toBe('Semanal · mar–jue');
      expect(encabezadoCadencia('diaria', null)).toBe('Diaria (L–V)');
    });

    it('por qué no se genera', () => {
      expect(motivoNoSeGenera(fila({ cadencia: 'no_se_genera' }))).toBe('No se genera');
      expect(motivoNoSeGenera(fila({ cadencia: 'quincenal', semana: '2026-S51' }))).toBe('Cada 2 semanas: no toca en S51');
      expect(motivoNoSeGenera(fila({ cadencia: 'mensual' }))).toBe('Mensual: solo la primera semana del mes');
      expect(motivoNoSeGenera(fila({ cadencia: 'trimestral', cadencia_catalogo: 'segun_contrato' }))).toBe(
        'Según contrato (trimestral): no se genera',
      );
    });

    it('chip de origen', () => {
      expect(etiquetaOrigen(fila({}))).toBe('Estándar');
      expect(
        etiquetaOrigen(fila({ origen: 'configurado', configurado_por: 'Axel (script)', configurado_en: '2026-12-03T18:00:00Z' })),
      ).toBe('Ajustado por Axel (script) · 3 dic 2026');
    });
  });

  describe('tarjetas', () => {
    it('una por elemento en `orden`; por proyecto, un bloque por cliente', () => {
      const plan = [
        fila({ catalogo_id: 'cat-wrap', nombre: 'Wrap', orden: 20, etiqueta: 'B', desarrollador_id: 'dev-nh', cliente_nombre: 'Nova Habita' }),
        fila({ catalogo_id: 'cat-wrap', nombre: 'Wrap', orden: 20, etiqueta: 'A', desarrollador_id: 'dev-nh', cliente_nombre: 'Nova Habita' }),
        fila({ catalogo_id: 'cat-wrap', nombre: 'Wrap', orden: 20, etiqueta: 'Z', desarrollador_id: 'dev-gc' }),
        fila({ catalogo_id: 'cat-ap', nombre: 'Apertura semanal', orden: 1, unidad: 'portafolio', desarrollador_id: null, cliente_nombre: null }),
        fila({ catalogo_id: 'cat-dc', nombre: 'Delivery C-level', orden: 5, unidad: 'cliente', cliente_nombre: 'Inverti' }),
        fila({ catalogo_id: 'cat-dc', nombre: 'Delivery C-level', orden: 5, unidad: 'cliente', cliente_nombre: 'Altiva' }),
      ];
      const tarjetas = armarTarjetas(plan);
      expect(tarjetas.map(t => t.nombre)).toEqual(['Apertura semanal', 'Delivery C-level', 'Wrap']);
      expect(tarjetas[1].lineas.map(l => l.cliente_nombre)).toEqual(['Altiva', 'Inverti']);
      const wrap = tarjetas[2];
      expect(wrap.lineas).toEqual([]);
      expect(wrap.bloques.map(b => b.clienteNombre)).toEqual(['Gran Ciudad', 'Nova Habita']);
      expect(wrap.bloques[1].reuniones.map(r => r.etiqueta)).toEqual(['A', 'B']);
      expect(otrosElementosPorProyecto(tarjetas, 'cat-wrap')).toEqual([]);
      expect(otrosElementosPorProyecto(tarjetas, 'cat-pre')).toEqual([{ catalogoId: 'cat-wrap', nombre: 'Wrap' }]);
    });

  });

  describe('tabla del catálogo', () => {
    const plan = [
      // Apertura: quitada a este CSA (regla "no se genera" en cartera).
      fila({
        catalogo_id: 'cat-ap',
        nombre: 'Apertura semanal',
        orden: 1,
        unidad: 'portafolio',
        desarrollador_id: null,
        cliente_nombre: null,
        etiqueta: null,
        origen: 'configurado',
        cadencia: 'no_se_genera',
        se_genera: false,
      }),
      // Delivery: un cliente ajustado que no toca esa semana.
      fila({ catalogo_id: 'cat-dc', nombre: 'Delivery C-level', orden: 5, unidad: 'cliente', desarrollador_id: 'dev-in', cliente_nombre: 'Inverti' }),
      fila({
        catalogo_id: 'cat-dc',
        nombre: 'Delivery C-level',
        orden: 5,
        unidad: 'cliente',
        desarrollador_id: 'dev-al',
        cliente_nombre: 'Altiva',
        origen: 'configurado',
        cadencia: 'quincenal',
        se_genera: false,
      }),
      // Pre-junta: dos clientes, estándar.
      fila({}),
      fila({ desarrollador_id: 'dev-nh', cliente_nombre: 'Nova Habita', etiqueta: 'Nova Habita' }),
    ];
    const catalogo = [
      elemento({ id: 'cat-pre', nombre: 'Pre-junta', orden: 10, notas: 'Con el gerente de ventas' }),
      elemento({ id: 'cat-ap', nombre: 'Apertura semanal', unidad: 'portafolio', orden: 1, dia_sugerido: 'lun' }),
      elemento({ id: 'cat-dc', nombre: 'Delivery C-level', unidad: 'cliente', orden: 5 }),
      elemento({ id: 'cat-cm', nombre: 'Cierre de mes', unidad: 'portafolio', cadencia: 'mensual', orden: 80 }),
      elemento({ id: 'cat-mini', nombre: 'Mini-sesión', cadencia: 'por_evento', orden: 90 }),
      elemento({ id: 'cat-vieja', nombre: 'Vieja', orden: 3, activo: false }),
    ];

    it('una fila por instancia activa, en `orden`, con sus clientes', () => {
      const filas = armarFilasCatalogo(catalogo, armarTarjetas(plan), '2026-S50', 'Enrique');
      expect(filas.map(f => f.nombre)).toEqual(['Apertura semanal', 'Delivery C-level', 'Pre-junta', 'Cierre de mes', 'Mini-sesión']);
      const [ap, dc, pre, cm, mini] = filas;

      expect(ap.clientes).toBe('Toda la cartera');
      expect(ap.quitada).toBeTrue();
      expect(ap.nota).toBe('Quitada de Enrique');
      expect(ap.diaSugerido).toBe('lun');

      expect(dc.clientes).toBe('Altiva, Inverti');
      expect(dc.quitada).toBeFalse();
      expect(dc.nota).toBe('Ajustada en 1 cliente · 1 de 2 no se generan en S50');

      expect(pre.clientes).toBe('Gran Ciudad, Nova Habita');
      expect(pre.notas).toBe('Con el gerente de ventas');
      expect(pre.nota).toBeNull();
      expect(pre.tarjeta?.bloques.length).toBe(2);

      expect(cm.tarjeta).toBeNull();
      expect(cm.clientes).toBe('Sin filas para Enrique');

      expect(mini.porEvento).toBeTrue();
      expect(mini.clientes).toBe('—');
      expect(mini.nota).toBe('La crea el CSA cuando ocurre');
    });

    it('sin catálogo cargado, salen las instancias del plan', () => {
      const filas = armarFilasCatalogo([], armarTarjetas(plan), '2026-S50', 'Enrique');
      expect(filas.map(f => f.nombre)).toEqual(['Apertura semanal', 'Delivery C-level', 'Pre-junta']);
      expect(filas[2].notas).toBeNull();
    });

    it('una retirada no sale en la tabla aunque el plan la traiga', () => {
      const conVieja = [...plan, fila({ catalogo_id: 'cat-vieja', nombre: 'Vieja', orden: 3 })];
      const filas = armarFilasCatalogo(catalogo, armarTarjetas(conVieja), '2026-S50', 'Enrique');
      expect(filas.map(f => f.catalogoId)).not.toContain('cat-vieja');
    });

    it('quitada solo si todas sus filas tienen "no se genera" configurado', () => {
      const [ap, dc, pre] = armarTarjetas(plan);
      expect(estaQuitada(ap)).toBeTrue();
      expect(estaQuitada(dc)).toBeFalse();
      expect(estaQuitada(pre)).toBeFalse();
      const todo = armarTarjetas(plan.slice(1, 3).map(f => ({ ...f, origen: 'configurado', cadencia: 'no_se_genera' })));
      expect(estaQuitada(todo[0])).toBeTrue();
    });

    it('quitar de un CSA: una regla "no se genera" por cliente, o una en cartera', () => {
      const [ap, dc, pre] = armarTarjetas(plan);
      expect(destinosDeQuitar(ap)).toEqual([null]);
      expect(destinosDeQuitar(dc)).toEqual(['dev-al', 'dev-in']);
      expect(destinosDeQuitar(pre)).toEqual(['dev-gc', 'dev-nh']);
      expect(reunionesParaQuitar('proyecto')).toEqual([{ proyecto_ids: null, cadencia: 'no_se_genera' }]);
      expect(reunionesParaQuitar('cliente')).toEqual([{ cadencia: 'no_se_genera' }]);
      expect(reunionesParaQuitar('portafolio')).toEqual([{ cadencia: 'no_se_genera' }]);
    });

    it('unidad en la tabla', () => {
      expect(etiquetaUnidadTabla('portafolio')).toBe('Portafolio');
      expect(etiquetaUnidadTabla('cliente')).toBe('Cliente');
      expect(etiquetaUnidadTabla('proyecto')).toBe('Proyecto');
      expect(etiquetaUnidadTabla('otra')).toBe('otra');
    });
  });

  describe('agregar al catálogo', () => {
    const combos = combinaciones([
      { unidad: 'proyecto', cadencia: 'semanal' },
      { unidad: 'portafolio', cadencia: 'mensual' },
      { unidad: 'proyecto', cadencia: 'por_evento' },
      { unidad: 'proyecto', cadencia: 'semanal' },
      { unidad: 'portafolio', cadencia: 'semanal' },
      { unidad: 'cliente', cadencia: 'quincenal' },
    ]);

    it('solo las combinaciones de unidad y cadencia que ya existen', () => {
      expect(combos).toEqual([
        { unidad: 'portafolio', cadencia: 'mensual' },
        { unidad: 'portafolio', cadencia: 'semanal' },
        { unidad: 'cliente', cadencia: 'quincenal' },
        { unidad: 'proyecto', cadencia: 'por_evento' },
        { unidad: 'proyecto', cadencia: 'semanal' },
      ]);
      expect(unidadesDe(combos).map(u => u.etiqueta)).toEqual(['Portafolio', 'Cliente', 'Proyecto']);
      expect(cadenciasDeUnidad(combos, 'proyecto')).toEqual([
        { valor: 'por_evento', etiqueta: 'Por evento (la crea el CSA cuando ocurre)' },
        { valor: 'semanal', etiqueta: 'Semanal' },
      ]);
      expect(cadenciaPorOmision(combos, 'portafolio')).toBe('semanal');
      expect(cadenciaPorOmision(combos, 'cliente')).toBe('quincenal');
      expect(cadenciaPorOmision(combos, 'otra')).toBe('');
    });

    it('valida nombre, combinación y largos', () => {
      const nombres = [
        { nombre: 'Pre-junta', activo: true },
        { nombre: 'Vieja', activo: false },
      ];
      const base = { nombre: 'Revisión de pricing', unidad: 'proyecto', cadencia: 'semanal', diaSugerido: '', notas: '' };
      expect(validarInstancia(base, combos, nombres)).toBeNull();
      expect(validarInstancia({ ...base, nombre: ' ab ' }, combos, nombres)).toBe('El nombre debe tener entre 3 y 80 caracteres.');
      expect(validarInstancia({ ...base, nombre: ' pre-JUNTA ' }, combos, nombres)).toBe('Ya hay una instancia activa con ese nombre.');
      expect(validarInstancia({ ...base, nombre: 'Vieja' }, combos, nombres)).toBeNull();
      expect(validarInstancia({ ...base, unidad: 'cliente' }, combos, nombres)).toBe('Elige la unidad y la cadencia.');
      expect(validarInstancia({ ...base, diaSugerido: 'x'.repeat(31) }, combos, nombres)).toBe(
        'El día sugerido admite hasta 30 caracteres.',
      );
      expect(validarInstancia({ ...base, notas: 'x'.repeat(301) }, combos, nombres)).toBe('La nota admite hasta 300 caracteres.');
    });
  });

  describe('retiradas y bitácora del catálogo', () => {
    const personas = new Map([['u-pancho', 'Pancho']]);
    const cambios = [
      {
        catalogo_id: 'a',
        accion: 'baja',
        motivo: 'Ya no aplica',
        hecho_por: 'u-pancho',
        hecho_en: '2026-12-03T19:30:00Z',
        desde_semana: '2026-S50',
      },
      { catalogo_id: 'a', accion: 'baja', motivo: 'Vieja', hecho_por: 'u-pancho', hecho_en: '2026-11-01T19:30:00Z', desde_semana: '2026-S45' },
      { catalogo_id: 'c', accion: 'alta', motivo: null, hecho_por: 'u-x', hecho_en: '2026-12-01T18:00:00Z', desde_semana: '2026-S50' },
      {
        catalogo_id: 'c',
        accion: 'reactivacion',
        motivo: 'Vuelve',
        hecho_por: 'u-pancho',
        hecho_en: '2026-12-03T18:00:00Z',
        desde_semana: '2026-S50',
      },
    ];

    it('lista las retiradas por nombre, con la última baja', () => {
      const catalogo = [
        elemento({ id: 'a', nombre: 'Zeta', activo: false }),
        elemento({ id: 'b', nombre: 'Alfa', activo: false }),
        elemento({ id: 'c', nombre: 'Activa' }),
      ];
      expect(retiradas(catalogo, cambios, personas)).toEqual([
        { catalogoId: 'b', nombre: 'Alfa', unidad: 'proyecto', cadencia: 'semanal', detalle: 'Retirada antes de la bitácora del catálogo' },
        {
          catalogoId: 'a',
          nombre: 'Zeta',
          unidad: 'proyecto',
          cadencia: 'semanal',
          detalle: 'Retirada por Pancho · 3 dic 2026, 13:30 · desde 2026-S50 · Ya no aplica',
        },
      ]);
    });

    it('dice cuándo se agregó o reactivó (lo más reciente)', () => {
      expect(altaDe('c', cambios, personas)).toBe('Reactivada por Pancho · 3 dic 2026, 12:00 · desde 2026-S50 · Vuelve');
      expect(altaDe('c', cambios.slice(0, 3), personas)).toBe('Agregada por u-x · 1 dic 2026, 12:00 · desde 2026-S50');
      expect(altaDe('b', cambios, personas)).toBeNull();
    });
  });

  describe('Ajustar reuniones', () => {
    it('precarga desde las reglas vigentes', () => {
      expect(borradorDesdeReglas([], 'semanal').modo).toBe('estandar');
      const todo = borradorDesdeReglas([regla({ proyecto_ids: null, cadencia: 'quincenal' })], 'semanal');
      expect(todo.modo).toBe('cliente');
      expect(todo.cadenciaCliente).toBe('quincenal');
      const gina = borradorDesdeReglas(
        [
          regla({ proyecto_ids: ['p-torre', 'p-xelozia'], creado_en: '2026-12-03T18:00:00Z' }),
          regla({ proyecto_ids: ['p-medica'], cadencia: 'no_se_genera', creado_en: '2026-12-03T18:00:01Z' }),
        ],
        'semanal',
      );
      expect(gina.modo).toBe('personalizada');
      expect(gina.reuniones).toEqual([{ proyectoIds: ['p-torre', 'p-xelozia'], etiqueta: '', cadencia: 'semanal' }]);
      expect(gina.sinReunion).toEqual(['p-medica']);
    });

    it('un proyecto usado en otra reunión (o en "Sin reunión") se deshabilita', () => {
      const b: BorradorReuniones = {
        modo: 'personalizada',
        cadenciaCliente: 'semanal',
        reuniones: [
          { proyectoIds: ['p-torre', 'p-xelozia'], etiqueta: '', cadencia: 'semanal' },
          { proyectoIds: ['p-acordia'], etiqueta: '', cadencia: 'semanal' },
        ],
        sinReunion: ['p-medica'],
      };
      expect([...usadosFueraDe(b, 0)].sort()).toEqual(['p-acordia', 'p-medica']);
      expect([...usadosFueraDe(b, 1)].sort()).toEqual(['p-medica', 'p-torre', 'p-xelozia']);
      expect([...usadosFueraDe(b, -1)].sort()).toEqual(['p-acordia', 'p-torre', 'p-xelozia']);
    });

    it('"Siguen con su reunión propia": los que no están en ninguna', () => {
      const b: BorradorReuniones = {
        modo: 'personalizada',
        cadenciaCliente: 'semanal',
        reuniones: [{ proyectoIds: ['p-torre', 'p-xelozia'], etiqueta: '', cadencia: 'semanal' }],
        sinReunion: [],
      };
      expect(siguenConSuReunion(b, inverti).map(p => p.nombre)).toEqual(['ACORDIA', 'MEDICA COUNTRY']);
    });

    it('nombre automático: un proyecto, todos (el cliente) o "A + B"', () => {
      expect(nombreAutomatico(['p-acordia'], inverti, 'Inverti')).toBe('ACORDIA');
      expect(nombreAutomatico(['p-xelozia', 'p-torre'], inverti, 'Inverti')).toBe('TORRE MÉDICA ACUEDUCTO + XELOZIA');
      expect(nombreAutomatico(inverti.map(p => p.id), inverti, 'Inverti')).toBe('Inverti');
      expect(nombreAutomatico([], inverti, 'Inverti')).toBe('');
    });

    it('valida antes de mandar', () => {
      const base: BorradorReuniones = { modo: 'personalizada', cadenciaCliente: 'semanal', reuniones: [], sinReunion: [] };
      expect(validarBorrador({ ...base, modo: 'estandar' })).toBeNull();
      expect(validarBorrador(base)).toContain('al menos una reunión');
      expect(validarBorrador({ ...base, reuniones: [{ proyectoIds: [], etiqueta: '', cadencia: 'semanal' }] })).toContain(
        'La reunión 1 no tiene proyectos',
      );
      expect(
        validarBorrador({
          ...base,
          reuniones: [{ proyectoIds: ['p-torre'], etiqueta: '', cadencia: 'semanal' }],
          sinReunion: ['p-torre'],
        }),
      ).toBe('Un proyecto no puede estar en dos reuniones.');
      expect(validarBorrador({ ...base, sinReunion: ['p-medica'] })).toBeNull();
    });

    it('arma p_reuniones: estándar, todo el cliente y personalizada con "Sin reunión"', () => {
      const base: BorradorReuniones = { modo: 'estandar', cadenciaCliente: 'semanal', reuniones: [], sinReunion: [] };
      expect(reunionesDesdeBorrador(base, inverti)).toEqual([]);
      expect(reunionesDesdeBorrador({ ...base, modo: 'cliente' }, inverti)).toEqual([{ proyecto_ids: null, cadencia: 'semanal' }]);
      expect(
        reunionesDesdeBorrador(
          {
            ...base,
            modo: 'personalizada',
            reuniones: [
              { proyectoIds: ['p-xelozia', 'p-torre'], etiqueta: '  ', cadencia: 'semanal' },
              { proyectoIds: ['p-acordia'], etiqueta: ' Acordia mensual ', cadencia: 'mensual' },
            ],
            sinReunion: ['p-medica'],
          },
          inverti,
        ),
      ).toEqual([
        { proyecto_ids: ['p-torre', 'p-xelozia'], cadencia: 'semanal' },
        { proyecto_ids: ['p-acordia'], etiqueta: 'Acordia mensual', cadencia: 'mensual' },
        { proyecto_ids: ['p-medica'], cadencia: 'no_se_genera' },
      ]);
    });

    it('cadencias del armador según el catálogo', () => {
      expect(cadenciasDeReunion('diaria').map(o => o.valor)).toEqual(['semanal']);
      expect(cadenciasDeReunion('mensual').map(o => o.valor)).toEqual(['mensual']);
      expect(cadenciasDeReunion('semanal').map(o => o.valor)).toEqual(['semanal', 'quincenal', 'mensual']);
      expect(cadenciasDeCliente('semanal').map(o => o.valor)).toEqual(['semanal', 'quincenal', 'mensual', 'no_se_genera']);
    });
  });

  describe('historial', () => {
    const ctx: ContextoHistorial = {
      catalogo: new Map([
        ['cat-pre', { nombre: 'Pre-junta', unidad: 'proyecto' }],
        ['cat-dc', { nombre: 'Delivery C-level', unidad: 'cliente' }],
      ]),
      clientes: new Map([['dev-gc', 'Gran Ciudad']]),
      proyectos: new Map([
        ['p1', 'Torre 1'],
        ['p2', 'Torre 2'],
      ]),
      personas: new Map([['u-pancho', 'Pancho']]),
    };

    it('describe la regla: todos los proyectos, nombres o etiqueta', () => {
      const todos = lineaHistorial(regla({}), ctx);
      expect(todos.elemento).toBe('Pre-junta');
      expect(todos.cliente).toBe('Gran Ciudad');
      expect(todos.reunion).toBe('Todos los proyectos');
      expect(todos.cadencia).toBe('Semanal');
      expect(todos.desde).toBe('desde 2026-S50');
      expect(todos.quien).toBe('Axel (script) · 3 dic 2026, 12:00');
      expect(todos.reemplazo).toBeNull();
      expect(lineaHistorial(regla({ proyecto_ids: ['p1', 'p2'] }), ctx).reunion).toBe('Torre 1 + Torre 2');
      expect(lineaHistorial(regla({ proyecto_ids: ['p1', 'p2'], etiqueta: 'Torres' }), ctx).reunion).toBe('Torres');
      expect(lineaHistorial(regla({ catalogo_id: 'cat-dc', cadencia: 'quincenal' }), ctx).reunion).toBe('—');
      expect(lineaHistorial(regla({ desarrollador_id: null }), ctx).cliente).toBe('Toda la cartera');
    });

    it('una regla reemplazada dice por quién, cuándo y por qué', () => {
      const linea = lineaHistorial(
        regla({ activo: false, baja_por: 'u-pancho', baja_en: '2026-12-03T19:30:00Z', baja_motivo: 'Vuelve al estándar' }),
        ctx,
      );
      expect(linea.vigente).toBeFalse();
      expect(linea.reemplazo).toBe('Reemplazada por Pancho · 3 dic 2026, 13:30 · Vuelve al estándar');
    });
  });

  it('lee la respuesta de consolas_config_guardar', () => {
    expect(leerResultadoGuardar({ guardadas: 2, reemplazadas: 1, desde_semana: '2026-S50' })).toEqual({
      guardadas: 2,
      reemplazadas: 1,
      desdeSemana: '2026-S50',
    });
    expect(leerResultadoGuardar(null)).toEqual({ guardadas: 0, reemplazadas: 0, desdeSemana: '' });
  });
});
