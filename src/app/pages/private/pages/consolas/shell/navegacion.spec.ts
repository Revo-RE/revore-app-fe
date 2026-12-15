import { parametrosDePestana } from './navegacion';

describe('consolas · pestañas', () => {
  it('el director conserva el CSA elegido al cambiar de pestaña', () => {
    expect(parametrosDePestana('director', 'Gina')).toEqual({ csa: 'Gina' });
    expect(parametrosDePestana('director', 'PRUEBA')).toEqual({ csa: 'PRUEBA' });
  });

  it('sin CSA elegido, o para el CSA, las pestañas no llevan parámetros', () => {
    expect(parametrosDePestana('director', null)).toBeNull();
    expect(parametrosDePestana('director', '')).toBeNull();
    expect(parametrosDePestana('csa', 'Gina')).toBeNull();
    expect(parametrosDePestana(undefined, 'Gina')).toBeNull();
  });
});
