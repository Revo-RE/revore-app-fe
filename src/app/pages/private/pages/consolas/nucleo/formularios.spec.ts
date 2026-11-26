import { esUrlValida, textoONulo } from './formularios';

describe('consolas · formularios', () => {
  it('solo acepta ligas https', () => {
    expect(esUrlValida('https://drive.google.com/x')).toBeTrue();
    expect(esUrlValida(' https://x.com/r ')).toBeTrue();
    expect(esUrlValida('http://x.com')).toBeFalse();
    expect(esUrlValida('drive.google.com/x')).toBeFalse();
  });

  it('recorta y convierte lo vacío en null', () => {
    expect(textoONulo('  hola ')).toBe('hola');
    expect(textoONulo('   ')).toBeNull();
    expect(textoONulo(null)).toBeNull();
  });
});
