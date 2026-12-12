import type { Propuesta } from '../../datos/propuestas.repo';
import type { CatalogoRutina, InstanciaRutina } from '../../datos/rutina.repo';
import type { PerfilConsola } from '../../nucleo/tipos';
import {
  AVISO_INCOMPLETA,
  filtroDePropuestas,
  agruparPorNota,
  banderas,
  cambiosDePropuesta,
  camposOriginal,
  carteraDe,
  claveDeGrupo,
  esDeConversacion,
  esInterna,
  estaCompleta,
  etiquetaInstancia,
  faltantes,
  formDePropuesta,
  instanciasParaEvidencia,
  tipoDeFlag,
  validarParaAceptar,
  validarParaGuardar,
} from './propuestas.logica';

function prop(parcial: Partial<Propuesta>): Propuesta {
  return {
    id: 'p',
    tipo: 'actividad',
    csa_nombre: 'PRUEBA',
    semana: '2026-S49',
    origen: 'nota',
    contexto: null,
    vinculo: false,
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
    cita: null,
    flags: [],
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

  describe('lo acordado en conversación', () => {
    const enVivo = (parcial: Partial<Propuesta>) =>
      prop({
        origen: 'conversacion',
        contexto: 'Junta con Axel (Revo), 3 dic 2026, en vivo',
        documento_id: null,
        documento_url: null,
        documento_titulo: null,
        reunion_fecha: '2026-12-03',
        ...parcial,
      });

    it('sin nota, agrupa por contexto y fecha, sin liga', () => {
      const grupos = agruparPorNota([
        enVivo({ id: 'c1' }),
        enVivo({ id: 'c2', creado_en: '2026-12-01T09:00:00Z' }),
        enVivo({ id: 'c3', contexto: 'Llamada con la agencia', reunion_fecha: '2026-12-03' }),
        enVivo({ id: 'c4', reunion_fecha: '2026-12-02' }),
      ]);
      expect(grupos.length).toBe(3);
      const junta = grupos.find(g => g.actividades.some(a => a.id === 'c1'))!;
      expect(junta.actividades.map(a => a.id)).toEqual(['c2', 'c1']);
      expect(junta.documentoId).toBeNull();
      expect(junta.documentoUrl).toBeNull();
      expect(junta.documentoTitulo).toBe('Acordado en conversación');
      expect(junta.contexto).toBe('Junta con Axel (Revo), 3 dic 2026, en vivo');
      expect(junta.evidencia).toBeNull();
      // Misma junta en otra fecha: otro grupo.
      expect(grupos.find(g => g.actividades.some(a => a.id === 'c4'))).not.toBe(junta);
      expect(new Set(grupos.map(g => g.clave)).size).toBe(3);
    });

    it('con la nota ligada, se junta con el grupo de esa nota y su evidencia', () => {
      const grupos = agruparPorNota([
        prop({ id: 'n1', documento_id: 'doc-junta', documento_titulo: 'Junta Axel', reunion_fecha: '2026-12-03' }),
        enVivo({ id: 'c1', documento_id: 'doc-junta', documento_url: 'https://docs.google.com/x', documento_titulo: 'Junta Axel' }),
        prop({ id: 'e1', tipo: 'evidencia', vinculo: true, documento_id: 'doc-junta', reunion_fecha: '2026-12-03' }),
      ]);
      expect(grupos.length).toBe(1);
      expect(grupos[0].clave).toBe('nota:doc-junta');
      expect(grupos[0].documentoTitulo).toBe('Junta Axel');
      expect(grupos[0].contexto).toBeNull();
      expect(grupos[0].evidencia?.id).toBe('e1');
      expect(grupos[0].actividades.map(a => a.id).sort()).toEqual(['c1', 'n1']);
    });

    it('notas y conversaciones van juntas por fecha, la más reciente primero', () => {
      const grupos = agruparPorNota([
        prop({ id: 'n-vieja', documento_id: 'vieja', reunion_fecha: '2026-11-28' }),
        enVivo({ id: 'c-hoy', reunion_fecha: '2026-12-03' }),
        prop({ id: 'n-sin-fecha', documento_id: 'sin-fecha', reunion_fecha: null }),
        prop({ id: 'n-ayer', documento_id: 'ayer', reunion_fecha: '2026-12-02' }),
      ]);
      expect(grupos.map(g => g.actividades[0].id)).toEqual(['c-hoy', 'n-ayer', 'n-vieja', 'n-sin-fecha']);
    });

    it('la clave del grupo: la nota si hay; si no, contexto y fecha', () => {
      expect(claveDeGrupo({ documento_id: 'd1', contexto: 'X', reunion_fecha: '2026-12-03' })).toBe('nota:d1');
      expect(claveDeGrupo({ documento_id: null, contexto: ' X ', reunion_fecha: '2026-12-03' })).toBe('conversacion:X|2026-12-03');
      expect(claveDeGrupo({ documento_id: null, contexto: null, reunion_fecha: null })).toBe('conversacion:|');
      expect(esDeConversacion({ origen: 'conversacion' })).toBeTrue();
      expect(esDeConversacion({ origen: 'nota' })).toBeFalse();
    });
  });

  it('lee qué resaltar de las notas de Claude (flags)', () => {
    expect(banderas(['Rol supuesto', 'Fecha inferida', 'Métrica propuesta por Claude'], null)).toEqual({
      rol: true,
      fecha: true,
      metrica: true,
      cartera: false,
      dueno: false,
    });
    expect(banderas(['Dueño por definir', 'Proyecto fuera de cartera: Torre Vieja'], null)).toEqual({
      rol: false,
      fecha: false,
      metrica: false,
      cartera: true,
      dueno: true,
    });
    expect(banderas([], null)).toEqual({ rol: false, fecha: false, metrica: false, cartera: false, dueno: false });
  });

  it('las propuestas viejas traían los avisos en el detalle', () => {
    const b = banderas(null, 'Rol supuesto: gerente. Fecha sugerida. Proyecto fuera de la cartera');
    expect([b.rol, b.fecha, b.cartera]).toEqual([true, true, true]);
  });

  it('clasifica las notas: neutral, atención o escala', () => {
    expect(tipoDeFlag('Fecha inferida')).toBe('neutral');
    expect(tipoDeFlag('Interno Revo')).toBe('neutral');
    expect(tipoDeFlag('Depende de: el render')).toBe('neutral');
    expect(tipoDeFlag('Dueño por definir')).toBe('atencion');
    expect(tipoDeFlag('Posible duplicado de: Enviar minuta')).toBe('atencion');
    expect(tipoDeFlag('Cliente sugerido: Tao')).toBe('atencion');
    expect(tipoDeFlag('Proyecto fuera de cartera: Torre')).toBe('atencion');
    expect(tipoDeFlag('Escala al director: precio')).toBe('escala');
  });

  it('una nota con compromisos "Interno Revo" es junta interna', () => {
    expect(esInterna(prop({ flags: ['Interno Revo'] }))).toBeTrue();
    expect(esInterna(prop({ flags: ['Fecha inferida'] }))).toBeFalse();
    const [g] = agruparPorNota([prop({ id: 'a', flags: ['Interno Revo'] }), prop({ id: 'b' })]);
    expect(g.interna).toBeTrue();
    expect(agruparPorNota([prop({})])[0].interna).toBeFalse();
  });

  it('para evidencia solo ofrece instancias pendientes sin evidencia', () => {
    const lista = instanciasParaEvidencia([
      inst({ id: 'ok' }),
      inst({ id: 'hecha', estatus: 'hecha' }),
      inst({ id: 'con-evidencia', evidencia_url: 'https://x.com' }),
    ]);
    expect(lista.map(i => i.id)).toEqual(['ok']);
  });

  it('la etiqueta de la instancia distingue la segunda mini-sesión del mismo proyecto', () => {
    const catalogo = [{ id: 'c', nombre: 'Mini-sesión' } as CatalogoRutina];
    const primera = inst({ proyecto_id: 'p1', proyecto_nombre: 'Torre' });
    const segunda = inst({ proyecto_id: 'p1', proyecto_nombre: 'Torre', ocurrencia: 2 });
    expect(etiquetaInstancia(primera, catalogo, '2026-S49')).toBe('Mini-sesión · Torre');
    expect(etiquetaInstancia(segunda, catalogo, '2026-S49')).toBe('Mini-sesión (2) · Torre');
    expect(etiquetaInstancia(segunda, catalogo, '2026-S50')).toBe('Mini-sesión (2) · Torre (2026-S49)');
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
    expect(validarParaAceptar({ ...f, metricaExito: '' })).toBe(AVISO_INCOMPLETA);
    expect(validarParaAceptar({ ...f, vence: '' })).toBe(AVISO_INCOMPLETA);
    expect(validarParaAceptar({ ...f, responsableRol: '' })).toBe(AVISO_INCOMPLETA);
    expect(validarParaAceptar({ ...f, titulo: '' })).toBe('Falta la acción.');
    expect(validarParaGuardar({ ...f, vence: '' })).toBeNull();
    expect(validarParaGuardar({ ...f, vence: '5 dic' })).not.toBeNull();
  });

  it('marca lo que falta: Claude ya no inventa fecha ni métrica', () => {
    const incompleta = formDePropuesta(prop({ vence: null, metrica_exito: null }));
    expect(faltantes(incompleta)).toEqual({ rol: false, vence: true, metrica: true });
    expect(estaCompleta(incompleta)).toBeFalse();
    expect(estaCompleta({ ...incompleta, vence: '2026-12-10', metricaExito: 'Minuta enviada' })).toBeTrue();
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
