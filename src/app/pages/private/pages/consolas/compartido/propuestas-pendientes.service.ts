import { Injectable, inject, signal } from '@angular/core';
import { PropuestasRepo } from '../datos/propuestas.repo';
import { SesionConsolaService } from '../nucleo/sesion-consola.service';

/** Contador de propuestas pendientes del CSA conectado, para la pestaña "Propuestas". */
@Injectable({ providedIn: 'root' })
export class PropuestasPendientesService {
  private readonly repo = inject(PropuestasRepo);
  private readonly sesion = inject(SesionConsolaService);

  readonly cuenta = signal(0);

  async refrescar(): Promise<void> {
    const perfil = this.sesion.perfil();
    if (!perfil || perfil.rol !== 'csa') {
      this.cuenta.set(0);
      return;
    }
    // Siempre por usuario_id: la base deja a un CSA leer las propuestas de otros.
    const r = await this.repo.contarPendientes(perfil.id);
    // Si falla, el contador no se muestra; la pantalla dirá el error al abrirla.
    this.cuenta.set(r.ok ? r.datos : 0);
  }
}
