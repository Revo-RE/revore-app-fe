import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, leer } from './cliente-consola.service';
import { COLUMNAS_PERFIL, esRolConsola, type Fila, type PerfilConsola } from '../nucleo/tipos';
import { exito, type Resultado } from '../nucleo/resultado';

/** Directorio `consola_usuarios`. En v1 solo se lee (las altas las hace Axel). */
@Injectable({ providedIn: 'root' })
export class UsuariosRepo {
  private readonly cliente = inject(ClienteConsolaService);

  /**
   * La fila propia. La permite la política `consola_usuarios_ve_propio`.
   * Regresa null si no hay fila (o si trae un rol que la app no conoce).
   */
  async miPerfil(usuarioId: string): Promise<Resultado<PerfilConsola | null>> {
    const r = await leer(
      this.cliente.lectura('consola_usuarios').select(COLUMNAS_PERFIL).eq('id', usuarioId).maybeSingle(),
    );
    if (!r.ok) return r;
    const fila = r.datos;
    if (!fila || !esRolConsola(fila.rol)) return exito(null);
    return exito({ ...fila, rol: fila.rol });
  }

  /**
   * Los `csa_nombre` de los CSAs activos, en orden alfabético. Solo el director
   * ve todas las filas del directorio; un CSA recibe solo la suya.
   */
  async csasActivos(): Promise<Resultado<string[]>> {
    const r = await leer(
      this.cliente
        .lectura('consola_usuarios')
        .select('csa_nombre')
        .eq('rol', 'csa')
        .eq('activo', true)
        .not('csa_nombre', 'is', null)
        .order('csa_nombre'),
    );
    if (!r.ok) return r;
    const nombres = r.datos.map(f => f.csa_nombre).filter((n): n is string => !!n);
    return exito([...new Set(nombres)]);
  }

  /**
   * Todo el directorio (solo el director recibe todas las filas): los CSAs de
   * la configuración, por id, y los nombres de quien hizo cada cambio.
   */
  directorio(): Promise<Resultado<FilaDirectorio[]>> {
    return leer(this.cliente.lectura('consola_usuarios').select('id, nombre, rol, csa_nombre, activo'));
  }
}

export type FilaDirectorio = Pick<Fila<'consola_usuarios'>, 'id' | 'nombre' | 'rol' | 'csa_nombre' | 'activo'>;
