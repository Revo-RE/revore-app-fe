import type { Propuesta } from '../../datos/propuestas.repo';
import type { InstanciaRutina } from '../../datos/rutina.repo';
import type { PerfilConsola } from '../../nucleo/tipos';
import {
  filtroDePropuestas,
  agruparPorNota,
  banderas,
  cambiosDePropuesta,
  camposOriginal,
  carteraDe,
  formDePropuesta,
  instanciasParaEvidencia,
  validarParaAceptar,
  validarParaGuardar,
} from './propuestas.logica';

function prop(parcial: Partial<Propuesta>): Propuesta {
  return {
    id: 'p',
    tipo: 'actividad',
    csa_nombre: 'PRUEBA',
    semana: '2026-S49',
    documento_id: 'doc',
    documento_url: 'https://example.com/nota',
    documento_titulo: 'Junta',
    reunion_fecha: '2026-12-01',
    instancia_id: null,
    cliente_nombre: null,
    proyecto_id: null,
    titulo: 'Enviar minuta',
    responsable_rol: 'gerente',
    responsable_nombre: 'Luis',
    vence: '2026-12-05',
    metrica_exito: 'Minuta enviada',
    detalle: null,
    estado: 'pendiente',
    original: null,
    editado_en: null,
    editado_por: null,
    motivo_descarte: null,
    actividad_id: null,
    resuelto_en: null,
    creado_en: '2026-12-01T10:00:00Z',
    ...parcial,
  };
}

function inst(parcial: Partial<InstanciaRutina>): InstanciaRutina {
  return {
    id: 'i',
    catalogo_id: 'c',
    semana: '2026-S49',
    csa_nombre: 'Gina',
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

describe('consolas · propuestas (lógica)', () => {
  it('el CSA lee solo lo suyo por usuario_id; el director, el CSA elegido por nombre', () => {
    const csa: PerfilConsola = { id: 'u-1', correo: 'x@revore.mx', nombre: 'Gina', rol: 'csa', csa_nombre: 'Gina', activo: true };
    const director: PerfilConsola = { ...csa, id: 'u-2', rol: 'director', csa_nombre: null };
    expect(filtroDePropuestas(csa, 'Gina')).toEqual({ usuarioId: 'u-1' });
    expect(filtroDePropuestas(csa, 'Carlos')).toBeNull();
    expect(filtroDePropuestas(director, 'Gina')).toEqual({ csaNombre: 'Gina' });
    expect(filtroDePropuestas(director, null)).toBeNull();
    expect(filtroDePropuestas(null, 'Gina')).toBeNull();
  });

  it('agrupa por nota, la reunión más reciente primero, con su evidencia aparte', () => {
    const grupos = agruparPorNota([
      prop({ id: 'a1', documento_id: 'vieja', reunion_fecha: '2026-11-20' }),
      prop({ id: 'e1', documento_id: 'nueva', tipo: 'evidencia', reunion_fecha: '2026-12-01' }),
      prop({ id: 'a2', documento_id: 'nueva', reunion_fecha: '2026-12-01', creado_en: '2026-12-01T11:00:00Z' }),
      prop({ id: 'a3', documento_id: 'nueva', reunion_fecha: '2026-12-01', creado_en: '2026-12-01T09:00:00Z' }),
      prop({ id: 'a4', documento_id: 'sin-fecha', reunion_fecha: null }),
    ]);
    expect(grupos.map(g => g.documentoId)).toEqual(['nueva', 'vieja', 'sin-fecha']);
    expect(grupos[0].evidencia?.id).toBe('e1');
    expect(grupos[0].actividades.map(a => a.id)).toEqual(['a3', 'a2']);
    expect(grupos[1].evidencia).toBeNull();
  });

  it('lee las banderas que Claude deja en el detalle', () => {
    expect(banderas('Rol supuesto: gerente. Fecha sugerida.')).toEqual({ rol: true, fecha: true, cartera: false });
    expect(banderas('Proyecto fuera de la cartera')).toEqual({ rol: false, fecha: false, cartera: true });
    expect(banderas(null)).toEqual({ rol: false, fecha: false, cartera: false });
  });

  it('para evidencia solo ofrece instancias pendientes sin evidencia', () => {
    const lista = instanciasParaEvidencia([
      inst({ id: 'ok' }),
      inst({ id: 'hecha', estatus: 'hecha' }),
      inst({ id: 'con-evidencia', evidencia_url: 'https://x.com' }),
    ]);
    expect(lista.map(i => i.id)).toEqual(['ok']);
  });

  it('arma la cartera con los clientes y proyectos de la rutina', () => {
    const c = carteraDe([
      inst({ cliente_nombre: 'Altiva', proyecto_id: 'p1', proyecto_nombre: 'Torre' }),
      inst({ cliente_nombre: 'Altiva', proyecto_id: 'p1', proyecto_nombre: 'Torre' }),
      inst({ cliente_nombre: 'Coral' }),
      inst({}),
    ]);
    expect(c.clientes).toEqual(['Altiva', 'Coral']);
    expect(c.proyectos).toEqual([{ proyectoId: 'p1', proyectoNombre: 'Torre', clienteNombre: 'Altiva' }]);
  });

  describe('cambios', () => {
    const cartera = { proyectos: [{ proyectoId: 'p1', proyectoNombre: 'Torre', clienteNombre: 'Altiva' }], clientes: ['Altiva', 'Coral'] };

    it('sin tocar nada no hay cambios', () => {
      const p = prop({});
      expect(cambiosDePropuesta(p, formDePropuesta(p), cartera)).toEqual({});
    });

    it('solo manda lo que cambió; vacío es null', () => {
      const p = prop({ instancia_id: 'i1' });
      const f = { ...formDePropuesta(p), titulo: 'Enviar minuta corregida', instanciaId: '' };
      expect(cambiosDePropuesta(p, f, cartera)).toEqual({ titulo: 'Enviar minuta corregida', instancia_id: null });
    });

    it('con proyecto, el cliente es el del proyecto', () => {
      const p = prop({});
      const f = { ...formDePropuesta(p), proyectoId: 'p1' };
      expect(cambiosDePropuesta(p, f, cartera)).toEqual({ proyecto_id: 'p1', cliente_nombre: 'Altiva' });
    });

    it('sin proyecto, el cliente elegido', () => {
      const p = prop({ proyecto_id: 'p1', cliente_nombre: 'Altiva' });
      const f = { ...formDePropuesta(p), proyectoId: '', clienteNombre: 'Coral' };
      expect(cambiosDePropuesta(p, f, cartera)).toEqual({ proyecto_id: null, cliente_nombre: 'Coral' });
    });
  });

  it('para aceptar pide los cuatro elementos; para guardar solo revisa la fecha', () => {
    const f = formDePropuesta(prop({}));
    expect(validarParaAceptar(f)).toBeNull();
    expect(validarParaAceptar({ ...f, metricaExito: '' })).not.toBeNull();
    expect(validarParaAceptar({ ...f, vence: '' })).not.toBeNull();
    expect(validarParaGuardar({ ...f, vence: '' })).toBeNull();
    expect(validarParaGuardar({ ...f, vence: '5 dic' })).not.toBeNull();
  });

  it('muestra lo que propuso Claude con nombres legibles', () => {
    const campos = camposOriginal(
      { titulo: 'Enviar minuta', vence: '2026-12-04', instancia_id: null, responsable_rol: 'gerente', proyecto_id: 'p1' },
      id => (id === 'p1' ? 'Torre' : id),
      id => id,
    );
    expect(campos).toEqual([
      { etiqueta: 'Acción', valor: 'Enviar minuta' },
      { etiqueta: 'Rol del responsable', valor: 'Gerente' },
      { etiqueta: 'Vence', valor: '2026-12-04' },
      { etiqueta: 'Proyecto', valor: 'Torre' },
      { etiqueta: 'Instancia de la rutina', valor: 'Compromiso suelto (sin rutina)' },
    ]);
    expect(camposOriginal(null, x => x, x => x)).toEqual([]);
  });
});
