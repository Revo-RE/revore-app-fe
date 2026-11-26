import { escribirUna, escribirVarias, leer, type ClienteConsolaService } from './cliente-consola.service';

// Respuestas con la forma de PostgREST, sin red.
const conDatos = <T>(data: T) => Promise.resolve({ data, error: null });
const conError = (code: string, message: string, hint: string | null = null) =>
  Promise.resolve({ data: null, error: { code, message, details: null, hint } });

// ─── Revisión en compilación: el builder de consola no tiene delete ni upsert ───
type Builder = ReturnType<ClienteConsolaService['tabla']>;
type Prohibidos = Extract<keyof Builder, 'delete' | 'upsert'>;
const sinProhibidos: [Prohibidos] extends [never] ? true : false = true;
type Permitidos = Extract<keyof Builder, 'select' | 'insert' | 'update'>;
const conPermitidos: [Exclude<'select' | 'insert' | 'update', Permitidos>] extends [never] ? true : false = true;

// ─── …y el de lectura solo tiene select ───
type Lectura = ReturnType<ClienteConsolaService['lectura']>;
const soloSelect: [Exclude<keyof Lectura, 'select'>] extends [never] ? true : false = true;
const conSelect: 'select' extends keyof Lectura ? true : false = true;

describe('consolas · capa de datos', () => {
  it('el builder de consola no expone delete ni upsert (revisado al compilar)', () => {
    expect(sinProhibidos).toBeTrue();
    expect(conPermitidos).toBeTrue();
  });

  it('el builder de lectura solo expone select (revisado al compilar)', () => {
    expect(soloSelect).toBeTrue();
    expect(conSelect).toBeTrue();
  });

  describe('leer', () => {
    it('regresa los datos', async () => {
      const r = await leer(conDatos([{ id: '1' }]));
      expect(r).toEqual({ ok: true, datos: [{ id: '1' }] });
    });

    it('traduce el error', async () => {
      const r = await leer(conError('42501', 'permission denied'));
      expect(r.ok).toBeFalse();
      if (!r.ok) expect(r.error.tipo).toBe('permiso');
    });

    it('una excepción de red no se escapa', async () => {
      const r = await leer(Promise.reject(new TypeError('Failed to fetch')));
      expect(r.ok).toBeFalse();
      if (!r.ok) expect(r.error.tipo).toBe('red');
    });
  });

  describe('escribirUna', () => {
    it('regresa la fila que devolvió la base', async () => {
      const r = await escribirUna(conDatos({ id: '1', estatus: 'hecha' }));
      expect(r).toEqual({ ok: true, datos: { id: '1', estatus: 'hecha' } });
    });

    it('0 filas (RLS filtró sin avisar) es error "sin efecto"', async () => {
      const r = await escribirUna(conDatos(null));
      expect(r.ok).toBeFalse();
      if (!r.ok) expect(r.error.tipo).toBe('sin_efecto');
    });

    it('el error del trigger llega traducido', async () => {
      const r = await escribirUna(conError('P0001', 'semana sellada', 'sellado'));
      expect(r.ok).toBeFalse();
      if (!r.ok) expect(r.error.tipo).toBe('sellado');
    });
  });

  describe('escribirVarias', () => {
    it('acepta cuando regresan todas las filas', async () => {
      const r = await escribirVarias(conDatos([{ id: '1' }, { id: '2' }]), 2);
      expect(r.ok).toBeTrue();
    });

    it('menos filas de las esperadas es error "sin efecto"', async () => {
      const r = await escribirVarias(conDatos([{ id: '1' }]), 2);
      expect(r.ok).toBeFalse();
      if (!r.ok) expect(r.error.tipo).toBe('sin_efecto');
    });
  });
});
