import { Injectable, inject } from '@angular/core';
import { ClienteConsolaService, escribirUna, leer } from './cliente-consola.service';
import type { Fila } from '../nucleo/tipos';
import type { Resultado } from '../nucleo/resultado';

// Personas de trabajo (gerentes, agencias, proveedores, gente de Revo). La
// consola no lee ni escribe su correo ni su teléfono: no los necesita.

const COLUMNAS_RESPONSABLE = 'id, nombre, tipo, organizacion, puesto';

export type Responsable = Pick<Fila<'responsables'>, 'id' | 'nombre' | 'tipo' | 'organizacion' | 'puesto'>;

export interface NuevoResponsable {
  nombre: string;
  tipo: string;
  organizacion: string | null;
  puesto: string | null;
}

@Injectable({ providedIn: 'root' })
export class ResponsablesRepo {
  private readonly cliente = inject(ClienteConsolaService);

  activos(): Promise<Resultado<Responsable[]>> {
    return leer(
      this.cliente.lectura('responsables').select(COLUMNAS_RESPONSABLE).eq('activo', true).order('nombre'),
    );
  }

  crear(datos: NuevoResponsable): Promise<Resultado<Responsable>> {
    return escribirUna(
      this.cliente
        .tabla('responsables')
        .insert({ nombre: datos.nombre, tipo: datos.tipo, organizacion: datos.organizacion, puesto: datos.puesto })
        .select(COLUMNAS_RESPONSABLE)
        .maybeSingle(),
    );
  }
}
