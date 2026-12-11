import type { ElementoCatalogo, FilaPlan, ReglaConfig } from '../../datos/configuracion.repo';
import { leerResultadoGuardar } from '../../datos/configuracion.repo';
import type { CambioCatalogo } from '../../datos/catalogo.repo';
import type { FilaDirectorio } from '../../datos/usuarios.repo';
import {
  ESTANDAR,
  UNIDADES_NUEVA,
  PARA_TODOS,
  alcanceDe,
  armarFilasCatalogo,
  armarTarjetas,
  asignadosPorInstancia,
  bannerQuitada,
  borradorDesdeReglas,
  cadenciaDelCatalogo,
  cadenciasDeCliente,
  cadenciasDeReunion,
  cadenciasDeUnidad,
  claveCadencia,
  csaElegido,
  csasConfigurables,
  estadoDelCatalogo,
  estaQuitada,
  etiquetaChip,
  etiquetaOrigen,
  etiquetaUnidadTabla,
  filasDelCatalogo,
  laGenera,
  lineaCambioCatalogo,
  lineaHistorial,
  mismoAlcance,
  motivoNoSeGenera,
  nombreAutomatico,
  nombresDeAlcance,
  opcionesCadencia,
  opcionesDeFila,
  opcionesPosicion,
  otrosElementosPorProyecto,
  paraEnFrase,
  retiradasDelCatalogo,
  reunionesDeCadencia,
  reunionesDesdeBorrador,
  semanasDeVistaPrevia,
  siguenConSuReunion,
  textoEliminada,
  textoPara,
  textoReactivar,
  textoRetirada,
  usadosFueraDe,
  usuarioIdsDeAlcance,
  validarAlcance,
  validarBorrador,
  validarInstancia,
  validarMotivo,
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
    vigente_desde: null,
    para_todos: true,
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
    quitada_del_csa: false,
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
      // "Aplicar también a": solo las activas del catálogo.
      expect(otrosElementosPorProyecto(tarjetas, 'cat-pre', new Set(['cat-pre', 'cat-ap']))).toEqual([]);
    });
  });

  describe('catálogo · todos los CSA', () => {
    const catalogo = [
      elemento({ id: 'cat-pre', nombre: 'Pre-junta', orden: 10, dia_sugerido: 'mar–jue', notas: ' Minuta en Drive ' }),
      elemento({ id: 'cat-ap', nombre: 'Apertura diaria', unidad: 'portafolio', cadencia: 'diaria', orden: 2, dia_sugerido: 'L–V' }),
      elemento({ id: 'cat-cm', nombre: 'Cierre de mes', unidad: 'portafolio', cadencia: 'mensual', orden: 80 }),
      elemento({ id: 'cat-dc', nombre: 'Delivery C-level', unidad: 'cliente', cadencia: 'según contrato', orden: 5 }),
      elemento({ id: 'cat-mini', nombre: 'Mini-sesión', cadencia: 'por_evento', orden: 90 }),
      elemento({ id: 'cat-nueva', nombre: 'PRUEBA · no usar', unidad: 'portafolio', orden: 95, vigente_desde: '2026-S50' }),
      elemento({ id: 'cat-vieja', nombre: 'Vieja', orden: 3, activo: false }),
    ];

    it('las activas en `orden`, con cadencia, unidad, quién la genera y estado', () => {
      const filas = filasDelCatalogo(catalogo, '2026-S49');
      expect(filas.map(f => f.nombre)).toEqual([
        'Apertura diaria',
        'Delivery C-level',
        'Pre-junta',
        'Cierre de mes',
        'Mini-sesión',
        'PRUEBA · no usar',
      ]);
      expect(filas.map(f => f.cadencia)).toEqual([
        'L–V',
        'Según contrato',
        'Semanal · mar–jue',
        'Mensual · semana 1',
        'Por evento',
        'Semanal',
      ]);
      expect(filas.map(f => f.unidad)).toEqual(['Portafolio', 'Cliente', 'Proyecto', 'Portafolio', 'Proyecto', 'Portafolio']);
      expect(filas.map(f => f.laGenera)).toEqual([
        'Una fila por semana, casillas L–V',
        'Según la cadencia del contrato',
        'El sistema, cada lunes',
        'El sistema, al abrir el mes',
        'El CSA, cuando ocurre',
        'El sistema, cada lunes',
      ]);
      expect(filas[2].notas).toBe('Minuta en Drive');
      expect(filas[0].estado).toBe('Activa');
      expect(filas[5].estado).toBe('Desde S50');
      expect(filas[5].porEmpezar).toBeTrue();
      expect(filasDelCatalogo(catalogo, '2026-S50')[5].estado).toBe('Activa');
    });

    it('estado y cadencia en los bordes', () => {
      expect(estadoDelCatalogo('2027-S01', '2026-S52')).toBe('Desde S01');
      expect(estadoDelCatalogo(null, '2026-S49')).toBe('Activa');
      expect(estadoDelCatalogo('2026-S50', null)).toBe('Activa');
      expect(cadenciaDelCatalogo('semanal', null)).toBe('Semanal');
      expect(cadenciaDelCatalogo('mensual', 'semana 1')).toBe('Mensual · semana 1');
      expect(cadenciaDelCatalogo('mensual', 'lun')).toBe('Mensual · semana 1 · lun');
      expect(cadenciaDelCatalogo('trimestral', null)).toBe('Trimestral');
      expect(claveCadencia('Según contrato (quincenal)')).toBe('segun_contrato');
      expect(laGenera('otra')).toBe('El sistema');
      expect(etiquetaUnidadTabla('portafolio')).toBe('Portafolio');
      expect(etiquetaUnidadTabla('otra')).toBe('otra');
    });

    const personas = new Map([['u-pancho', 'Pancho']]);
    const cambios: CambioCatalogo[] = [
      {
        id: 'k1',
        catalogo_id: 'cat-vieja',
        accion: 'retiro',
        motivo: 'Ya no aplica',
        por: 'u-pancho',
        en: '2026-12-03T19:30:00Z',
        desde_semana: '2026-S50',
        instancia: null,
      },
      {
        id: 'k2',
        catalogo_id: 'cat-vieja',
        accion: 'retiro',
        motivo: 'Antes',
        por: 'u-pancho',
        en: '2026-11-01T19:30:00Z',
        desde_semana: '2026-S45',
        instancia: null,
      },
      {
        id: 'k3',
        catalogo_id: 'cat-nueva',
        accion: 'alta',
        motivo: 'prueba de catálogo',
        por: 'Axel',
        en: '2026-12-03T18:00:00Z',
        desde_semana: '2026-S50',
        instancia: null,
      },
      {
        id: 'k4',
        catalogo_id: 'cat-x',
        accion: 'reactivacion',
        motivo: ' ',
        por: 'u-pancho',
        en: '2026-12-02T18:00:00Z',
        desde_semana: '2026-S50',
        instancia: null,
      },
    ];

    it('retiradas aparte, en `orden`, con su último retiro', () => {
      const r = retiradasDelCatalogo(
        [...catalogo, elemento({ id: 'cat-otra', nombre: 'Otra', orden: 1, activo: false })],
        cambios,
        personas,
      );
      expect(r.map(x => x.nombre)).toEqual(['Otra', 'Vieja']);
      expect(r[0].detalle).toBe('Retirada');
      expect(r[1].detalle).toBe('Retirada por Pancho · 3 dic 2026, 13:30 · desde 2026-S50 · Ya no aplica');
      expect(r[1].estado).toBe('Retirada');
    });

    it('historial del catálogo: fecha, instancia, acción, motivo, desde y quién', () => {
      const nombres = new Map(catalogo.map(c => [c.id, c.nombre]));
      expect(lineaCambioCatalogo(cambios[2], nombres, personas)).toEqual({
        id: 'k3',
        fecha: '3 dic 2026, 12:00',
        instancia: 'PRUEBA · no usar',
        accion: 'Alta',
        motivo: 'prueba de catálogo',
        desde: 'desde 2026-S50',
        quien: 'Axel',
      });
      expect(lineaCambioCatalogo(cambios[0], nombres, personas).accion).toBe('Retiro');
      const reactivada = lineaCambioCatalogo(cambios[3], nombres, personas);
      expect(reactivada.accion).toBe('Reactivación');
      expect(reactivada.instancia).toBe('—');
      expect(reactivada.motivo).toBe('—');
      expect(reactivada.quien).toBe('Pancho');
    });

    it('aviso al retirar, con las filas pendientes de esta semana', () => {
      expect(textoRetirada('2026-S50', 3)).toBe(
        'Retirada. Deja de generarse desde 2026-S50. Esta semana quedan 3 filas pendientes; cada CSA las cierra o las salta.',
      );
      expect(textoRetirada('2026-S50', 1)).toContain('Esta semana queda 1 fila pendiente; cada CSA la cierra o la salta.');
      expect(textoRetirada('2026-S50', 0)).toContain('Esta semana no quedan filas pendientes.');
    });
  });

  describe('agregar al catálogo', () => {
    it('"Según contrato" solo por cliente; no hay "cada 2 semanas"', () => {
      expect(UNIDADES_NUEVA.map(u => u.valor)).toEqual(['portafolio', 'cliente', 'proyecto']);
      expect(cadenciasDeUnidad('portafolio').map(c => c.valor)).toEqual(['semanal', 'diaria', 'mensual', 'por_evento']);
      expect(cadenciasDeUnidad('cliente').map(c => c.valor)).toEqual(['semanal', 'diaria', 'mensual', 'segun_contrato', 'por_evento']);
    });

    it('posición: "Al final" y después de cada activa, en `orden`', () => {
      const cat = [
        elemento({ id: 'b', nombre: 'B', orden: 2 }),
        elemento({ id: 'a', nombre: 'A', orden: 1 }),
        elemento({ id: 'z', nombre: 'Z', orden: 0, activo: false }),
      ];
      expect(opcionesPosicion(cat)).toEqual([
        { valor: '', etiqueta: 'Al final' },
        { valor: 'a', etiqueta: 'A' },
        { valor: 'b', etiqueta: 'B' },
      ]);
    });

    it('valida nombre, unidad, cadencia y motivo', () => {
      const nombres = [
        { nombre: 'Pre-junta', activo: true },
        { nombre: 'Vieja', activo: false },
      ];
      const base = { nombre: 'PRUEBA · no usar', unidad: 'portafolio', cadencia: 'semanal', motivo: 'prueba de catálogo' };
      expect(validarInstancia(base, nombres)).toBeNull();
      expect(validarInstancia({ ...base, nombre: ' ab ' }, nombres)).toBe('El nombre debe tener entre 3 y 80 caracteres.');
      expect(validarInstancia({ ...base, nombre: ' pre-JUNTA ' }, nombres)).toBe('Ya hay una instancia activa con ese nombre.');
      expect(validarInstancia({ ...base, nombre: 'Vieja' }, nombres)).toBeNull();
      expect(validarInstancia({ ...base, unidad: 'otra' }, nombres)).toBe('Elige la unidad.');
      expect(validarInstancia({ ...base, cadencia: 'segun_contrato' }, nombres)).toBe(
        '"Según contrato" solo aplica a instancias por cliente.',
      );
      expect(validarInstancia({ ...base, unidad: 'cliente', cadencia: 'segun_contrato' }, nombres)).toBeNull();
      expect(validarInstancia({ ...base, cadencia: 'quincenal' }, nombres)).toBe('Elige la cadencia.');
      expect(validarInstancia({ ...base, motivo: '  ' }, nombres)).toBe('Escribe el motivo.');
      expect(validarInstancia({ ...base, motivo: 'x'.repeat(301) }, nombres)).toBe('El motivo admite hasta 300 caracteres.');
      expect(validarMotivo('fin de la prueba')).toBeNull();
    });
  });

  describe('para quién es una instancia', () => {
    const directorio: FilaDirectorio[] = [
      { id: 'u-prueba', nombre: 'Axel', rol: 'csa', csa_nombre: 'PRUEBA', activo: true },
      { id: 'u-gina', nombre: 'Gina', rol: 'csa', csa_nombre: 'Gina', activo: true },
      { id: 'u-enrique', nombre: 'Enrique', rol: 'csa', csa_nombre: 'Enrique', activo: true },
      { id: 'u-carlos', nombre: 'Carlos', rol: 'csa', csa_nombre: 'Carlos', activo: true },
      { id: 'u-ex', nombre: 'Ex', rol: 'csa', csa_nombre: 'Ex', activo: false },
    ];
    const csas = csasConfigurables(directorio);
    const asignaciones = [
      { catalogo_id: 'cat-solo', usuario_id: 'u-prueba' },
      { catalogo_id: 'cat-varios', usuario_id: 'u-prueba' },
      { catalogo_id: 'cat-varios', usuario_id: 'u-gina' },
      { catalogo_id: 'cat-varios', usuario_id: 'u-enrique' },
      { catalogo_id: 'cat-varios', usuario_id: 'u-carlos' },
      { catalogo_id: 'cat-varios', usuario_id: 'u-carlos' },
      { catalogo_id: 'cat-varios', usuario_id: 'u-desconocido' },
    ];

    it('agrupa los CSA asignados por instancia, por nombre y PRUEBA al final', () => {
      const a = asignadosPorInstancia(asignaciones, directorio);
      expect(a.get('cat-solo')?.map(c => c.csaNombre)).toEqual(['PRUEBA']);
      expect(a.get('cat-varios')?.map(c => c.csaNombre)).toEqual(['Carlos', 'Enrique', 'Gina', 'PRUEBA']);
      expect(a.has('cat-otra')).toBeFalse();
    });

    it('columna "Para": Todos, hasta 3 nombres, o 2 nombres "y N más" con la lista en el tooltip', () => {
      expect(textoPara(true, ['Gina'])).toEqual({ texto: 'Todos', tooltip: null });
      expect(textoPara(false, ['PRUEBA'])).toEqual({ texto: 'PRUEBA', tooltip: null });
      expect(textoPara(false, ['Gina', 'Enrique', 'Carlos'])).toEqual({ texto: 'Gina, Enrique, Carlos', tooltip: null });
      expect(textoPara(false, ['Gina', 'Enrique', 'Carlos', 'PRUEBA'])).toEqual({
        texto: 'Gina, Enrique y 2 más',
        tooltip: 'Gina, Enrique, Carlos, PRUEBA',
      });
      expect(textoPara(false, [])).toEqual({ texto: '—', tooltip: null });
      expect(paraEnFrase(true, [])).toBe('todos los CSA');
      expect(paraEnFrase(false, ['Gina', 'Enrique'])).toBe('Gina, Enrique');
    });

    it('el catálogo dice para quién es cada instancia', () => {
      const asignados = asignadosPorInstancia(asignaciones, directorio);
      const filas = filasDelCatalogo(
        [
          elemento({ id: 'cat-todos', nombre: 'Para todos', orden: 1 }),
          elemento({ id: 'cat-solo', nombre: 'PRUEBA · solo para un CSA', orden: 2, para_todos: false }),
          elemento({ id: 'cat-varios', nombre: 'Varios', orden: 3, para_todos: false }),
        ],
        '2026-S50',
        asignados,
      );
      expect(filas.map(f => f.para)).toEqual(['Todos', 'PRUEBA', 'Carlos, Enrique y 2 más']);
      expect(filas[2].paraTooltip).toBe('Carlos, Enrique, Gina, PRUEBA');
      expect(filas.map(f => f.paraFrase)).toEqual(['todos los CSA', 'PRUEBA', 'Carlos, Enrique, Gina, PRUEBA']);
      expect(filas[0].asignados).toEqual([]);
      expect(filas[1].asignados.map(c => c.id)).toEqual(['u-prueba']);
    });

    it('"Para quién": precarga, nombres en el orden de la lista, ids y validación', () => {
      const asignados = asignadosPorInstancia([...asignaciones, { catalogo_id: 'cat-ex', usuario_id: 'u-ex' }], directorio);
      expect(alcanceDe(true, [], csas)).toEqual(PARA_TODOS);
      expect(alcanceDe(false, asignados.get('cat-solo')!, csas)).toEqual({ todos: false, usuarioIds: ['u-prueba'] });
      // Un CSA dado de baja no se precarga: la base solo acepta CSA activos.
      expect(alcanceDe(false, asignados.get('cat-ex')!, csas)).toEqual({ todos: false, usuarioIds: [] });

      const elegido = { todos: false, usuarioIds: ['u-prueba', 'u-gina'] };
      expect(nombresDeAlcance(elegido, csas)).toEqual(['Gina', 'PRUEBA']);
      expect(usuarioIdsDeAlcance(elegido)).toEqual(['u-prueba', 'u-gina']);
      expect(usuarioIdsDeAlcance({ todos: true, usuarioIds: ['u-gina'] })).toBeNull();

      expect(validarAlcance(PARA_TODOS)).toBeNull();
      expect(validarAlcance({ todos: false, usuarioIds: [] })).toBe('Elige al menos un CSA.');
      expect(validarAlcance(elegido)).toBeNull();

      expect(mismoAlcance(elegido, { todos: false, usuarioIds: ['u-gina', 'u-prueba'] })).toBeTrue();
      expect(mismoAlcance(elegido, { todos: false, usuarioIds: ['u-gina'] })).toBeFalse();
      expect(mismoAlcance(PARA_TODOS, { todos: true, usuarioIds: ['u-gina'] })).toBeTrue();
      expect(mismoAlcance(PARA_TODOS, elegido)).toBeFalse();
    });

    it('historial: "Cambio de CSA" y "Eliminación", con el nombre aunque ya no esté en el catálogo', () => {
      const base = { motivo: 'prueba', por: 'Axel', en: '2026-12-11T18:00:00Z', desde_semana: '2026-S51' };
      const alcance = lineaCambioCatalogo(
        { ...base, id: 'k5', catalogo_id: 'cat-borrada', accion: 'alcance', instancia: 'PRUEBA · solo para un CSA' },
        new Map(),
        new Map(),
      );
      expect(alcance.accion).toBe('Cambio de CSA');
      expect(alcance.instancia).toBe('PRUEBA · solo para un CSA');
      const eliminacion = lineaCambioCatalogo(
        { ...base, id: 'k6', catalogo_id: 'cat-x', accion: 'eliminacion', instancia: null },
        new Map([['cat-x', 'Del catálogo']]),
        new Map(),
      );
      expect(eliminacion.accion).toBe('Eliminación');
      expect(eliminacion.instancia).toBe('Del catálogo');
    });

    it('avisos al eliminar y al reactivar', () => {
      expect(textoEliminada(12)).toBe('Eliminada. Quedan 12 filas de semanas pasadas en el historial.');
      expect(textoEliminada(0)).toBe('Eliminada. Quedan 0 filas de semanas pasadas en el historial.');
      expect(textoEliminada(1)).toBe('Eliminada. Queda 1 fila de semanas pasadas en el historial.');
      const gina = [{ id: 'u-gina', csaNombre: 'Gina' }];
      expect(textoReactivar({ paraTodos: true, asignados: [], paraFrase: 'todos los CSA' }, '2026-S51')).toBe(
        'Vuelve a generarse para todos los CSA desde 2026-S51.',
      );
      expect(textoReactivar({ paraTodos: false, asignados: gina, paraFrase: 'Gina' }, '2026-S51')).toBe(
        'Vuelve a generarse para Gina desde 2026-S51.',
      );
      expect(textoReactivar({ paraTodos: false, asignados: [], paraFrase: 'todos los CSA' }, '2026-S51')).toBe(
        'Vuelve a generarse desde 2026-S51, para los CSA que tenga asignados.',
      );
    });
  });

  describe('rutina de un CSA', () => {
    const plan = [
      // Apertura: quitada a este CSA (en cartera, "no se genera" es la misma regla).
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
        motivo: 'No aplica',
        configurado_por: 'Axel',
        desde_semana: '2026-S50',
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
      expect(ap.nota).toBe('Quitada a Enrique');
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

    it('una instancia solo para algunos CSA sale solo a los suyos, con el chip y sus nombres', () => {
      const conSolo = [
        ...catalogo,
        elemento({ id: 'cat-solo', nombre: 'PRUEBA · solo para un CSA', unidad: 'portafolio', orden: 50, para_todos: false }),
        elemento({ id: 'cat-evento', nombre: 'Solo por evento', cadencia: 'por_evento', orden: 60, para_todos: false }),
      ];
      const asignados = new Map([
        ['cat-solo', [{ id: 'u-prueba', csaNombre: 'PRUEBA' }]],
        ['cat-evento', [{ id: 'u-gina', csaNombre: 'Gina' }, { id: 'u-prueba', csaNombre: 'PRUEBA' }]],
      ]);
      const tarjetas = armarTarjetas(plan);

      const deEnrique = armarFilasCatalogo(conSolo, tarjetas, '2026-S51', 'Enrique', { csaId: 'u-enrique', asignados });
      expect(deEnrique.map(f => f.catalogoId)).not.toContain('cat-solo');
      expect(deEnrique.map(f => f.catalogoId)).not.toContain('cat-evento');
      expect(deEnrique.every(f => f.soloAlgunos === null)).toBeTrue();

      const dePrueba = armarFilasCatalogo(conSolo, tarjetas, '2026-S51', 'PRUEBA', { csaId: 'u-prueba', asignados });
      const solo = dePrueba.find(f => f.catalogoId === 'cat-solo')!;
      expect(solo.soloAlgunos).toBe('PRUEBA');
      expect(solo.clientes).toBe('Sin filas para PRUEBA');
      expect(dePrueba.find(f => f.catalogoId === 'cat-evento')?.soloAlgunos).toBe('Gina, PRUEBA');

      // Si el plan la trae, sale (el plan ya solo trae las que le tocan al CSA).
      const conFila = armarTarjetas([...plan, fila({ catalogo_id: 'cat-solo', nombre: 'PRUEBA · solo para un CSA', orden: 50 })]);
      const sinAsignacion = armarFilasCatalogo(conSolo, conFila, '2026-S51', 'Enrique', { csaId: 'u-enrique', asignados: new Map() });
      expect(sinAsignacion.find(f => f.catalogoId === 'cat-solo')?.soloAlgunos).toBe('Solo algunos CSA');
    });

    it('una retirada no sale en la tabla aunque el plan la traiga', () => {
      const conVieja = [...plan, fila({ catalogo_id: 'cat-vieja', nombre: 'Vieja', orden: 3 })];
      const filas = armarFilasCatalogo(catalogo, armarTarjetas(conVieja), '2026-S50', 'Enrique');
      expect(filas.map(f => f.catalogoId)).not.toContain('cat-vieja');
    });

    it('quitada al CSA: `quitada_del_csa`, o en cartera la regla "no se genera" (la misma)', () => {
      const [ap, dc, pre] = armarTarjetas(plan);
      expect(estaQuitada(ap)).toBeTrue();
      expect(bannerQuitada(ap, 'Enrique')).toBe('Quitada a Enrique desde 2026-S50 · No aplica · Axel');
      expect(estaQuitada(dc)).toBeFalse();
      expect(bannerQuitada(dc, 'Enrique')).toBeNull();
      expect(estaQuitada(pre)).toBeFalse();
      // Por cliente, "no se genera" en todos no es quitarla: solo cuenta `quitada_del_csa`.
      const todos = armarTarjetas(plan.slice(1, 3).map(f => ({ ...f, origen: 'configurado', cadencia: 'no_se_genera' })));
      expect(estaQuitada(todos[0])).toBeFalse();
      const quitada = armarTarjetas([
        fila({
          quitada_del_csa: true,
          se_genera: false,
          motivo: 'Ya no hace pre-juntas',
          configurado_por: 'Pancho',
          desde_semana: '2026-S51',
        }),
        fila({ desarrollador_id: 'dev-nh', cliente_nombre: 'Nova Habita', quitada_del_csa: true, se_genera: false }),
      ]);
      expect(estaQuitada(quitada[0])).toBeTrue();
      expect(bannerQuitada(quitada[0], 'Gina')).toBe('Quitada a Gina desde 2026-S51 · Ya no hace pre-juntas · Pancho');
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
