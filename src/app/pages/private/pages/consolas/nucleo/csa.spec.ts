import { csasVisibles, esDueno, resolverCsa } from './csa';
import type { PerfilConsola } from './tipos';

const csa: PerfilConsola = { id: 'u', correo: 'x@revore.mx', nombre: 'Gina', rol: 'csa', csa_nombre: 'Gina', activo: true };
const director: PerfilConsola = { ...csa, rol: 'director', csa_nombre: null, nombre: 'Diego' };

describe('consolas · de quién es la consola', () => {
  it('el director no ve al CSA de prueba salvo que lo pida', () => {
    expect(csasVisibles(['Gina', 'PRUEBA'], false)).toEqual(['Gina']);
    expect(csasVisibles(['Gina', 'PRUEBA'], true)).toEqual(['Gina', 'PRUEBA']);
  });

  it('un CSA siempre ve lo suyo, aunque pida otro', () => {
    expect(resolverCsa(csa, 'Carlos', ['Carlos', 'Gina'], ['Carlos', 'Gina'])).toBe('Gina');
  });

  it('el director ve el CSA pedido si existe; si no, el primero visible', () => {
    expect(resolverCsa(director, 'Carlos', ['Carlos', 'Gina'], ['Carlos', 'Gina'])).toBe('Carlos');
    expect(resolverCsa(director, 'Nadie', ['Carlos', 'Gina'], ['Carlos', 'Gina'])).toBe('Carlos');
    expect(resolverCsa(director, null, [], [])).toBeNull();
  });

  it('solo el CSA dueño escribe', () => {
    expect(esDueno(csa, 'Gina')).toBeTrue();
    expect(esDueno(csa, 'Carlos')).toBeFalse();
    expect(esDueno(director, 'Gina')).toBeFalse();
    expect(esDueno(null, 'Gina')).toBeFalse();
  });
});
