import { carteraDe, esAgrupada, idsPorNombrar, proyectosDeFila, type FilaConCartera } from './cartera';

function fila(parcial: Partial<FilaConCartera>): FilaConCartera {
  return { proyecto_id: null, proyecto_nombre: null, cliente_nombre: null, proyecto_ids: null, config_id: null, ...parcial };
}

describe('consolas · cartera', () => {
  const estandar = fila({ cliente_nombre: 'Inverti', proyecto_id: 'p-a', proyecto_nombre: 'ACORDIA' });
  // Pre-junta agrupada: su proyecto_nombre es el de la reunión, no un proyecto.
  const agrupada = fila({
    cliente_nombre: 'Inverti',
    proyecto_id: null,
    proyecto_nombre: 'TORRE MÉDICA ACUEDUCTO + XELOZIA',
    proyecto_ids: ['p-torre', 'p-xelozia'],
    config_id: 'cfg-1',
  });
  const nombres = new Map([
    ['p-torre', 'TORRE MÉDICA ACUEDUCTO'],
    ['p-xelozia', 'XELOZIA'],
  ]);

  it('una fila es agrupada si cubre más de un proyecto', () => {
    expect(esAgrupada(agrupada)).toBeTrue();
    expect(esAgrupada(estandar)).toBeFalse();
    expect(esAgrupada(fila({ proyecto_ids: ['p-a'] }))).toBeFalse();
  });

  it('los proyectos de una fila: proyecto_ids, o su proyecto_id', () => {
    expect(proyectosDeFila(agrupada)).toEqual(['p-torre', 'p-xelozia']);
    expect(proyectosDeFila(estandar)).toEqual(['p-a']);
    expect(proyectosDeFila(fila({ cliente_nombre: 'Inverti' }))).toEqual([]);
  });

  it('pide nombres solo de los proyectos que ninguna fila estándar nombra', () => {
    const conEstandarDeTorre = fila({ cliente_nombre: 'Inverti', proyecto_id: 'p-torre', proyecto_nombre: 'TORRE MÉDICA ACUEDUCTO' });
    expect(idsPorNombrar([estandar, agrupada])).toEqual(['p-torre', 'p-xelozia']);
    expect(idsPorNombrar([estandar, agrupada, conEstandarDeTorre])).toEqual(['p-xelozia']);
    expect(idsPorNombrar([estandar])).toEqual([]);
  });

  it('incluye los proyectos de las reuniones agrupadas, con su nombre de la lista madre', () => {
    const cartera = carteraDe([estandar, agrupada], nombres);
    expect(cartera.clientes).toEqual(['Inverti']);
    expect(cartera.proyectos.map(p => [p.proyectoId, p.proyectoNombre, p.clienteNombre])).toEqual([
      ['p-a', 'ACORDIA', 'Inverti'],
      ['p-torre', 'TORRE MÉDICA ACUEDUCTO', 'Inverti'],
      ['p-xelozia', 'XELOZIA', 'Inverti'],
    ]);
  });

  it('nunca ofrece el nombre de la reunión como proyecto', () => {
    // Aunque la base pusiera un proyecto_id en la fila agrupada.
    const conId = { ...agrupada, proyecto_id: 'p-torre' };
    const cartera = carteraDe([conId], new Map());
    expect(cartera.proyectos).toEqual([]);
    expect(carteraDe([conId], nombres).proyectos.map(p => p.proyectoNombre)).toEqual(['TORRE MÉDICA ACUEDUCTO', 'XELOZIA']);
  });

  it('una regla de un solo proyecto con nombre propio usa el nombre de la lista madre', () => {
    const renombrada = fila({
      cliente_nombre: 'Inverti',
      proyecto_id: 'p-torre',
      proyecto_nombre: 'Junta Torre',
      proyecto_ids: ['p-torre'],
      config_id: 'cfg-2',
    });
    expect(carteraDe([renombrada], nombres).proyectos.map(p => p.proyectoNombre)).toEqual(['TORRE MÉDICA ACUEDUCTO']);
  });

  it('sin proyecto_ids (rutina estándar) se comporta como siempre', () => {
    const cartera = carteraDe([estandar, estandar, fila({ cliente_nombre: 'Altiva' })]);
    expect(cartera.proyectos.length).toBe(1);
    expect(cartera.clientes).toEqual(['Altiva', 'Inverti']);
  });
});
