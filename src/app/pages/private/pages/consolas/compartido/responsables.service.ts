import { Injectable, inject, signal } from '@angular/core';
import { ResponsablesRepo, type NuevoResponsable, type Responsable } from '../datos/responsables.repo';
import type { ErrorConsola } from '../nucleo/errores';
import type { Resultado } from '../nucleo/resultado';

/** Lista de personas responsables, cargada una vez y compartida por las pantallas. */
@Injectable({ providedIn: 'root' })
export class ResponsablesService {
  private readonly repo = inject(ResponsablesRepo);

  readonly lista = signal<Responsable[]>([]);
  readonly error = signal<ErrorConsola | null>(null);
  private cargado = false;
  private enCurso: Promise<void> | null = null;

  asegurar(): Promise<void> {
    if (this.cargado) return Promise.resolve();
    this.enCurso ??= this.cargar().finally(() => (this.enCurso = null));
    return this.enCurso;
  }

  async recargar(): Promise<void> {
    this.cargado = false;
    return this.asegurar();
  }

  private async cargar(): Promise<void> {
    this.error.set(null);
    const r = await this.repo.activos();
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    this.lista.set(r.datos);
    this.cargado = true;
  }

  async crear(datos: NuevoResponsable): Promise<Resultado<Responsable>> {
    const r = await this.repo.crear(datos);
    if (r.ok) {
      this.lista.update(lista => [...lista, r.datos].sort((a, b) => a.nombre.localeCompare(b.nombre)));
    }
    return r;
  }
}
