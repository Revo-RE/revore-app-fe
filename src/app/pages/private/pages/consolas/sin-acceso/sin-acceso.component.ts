import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { SesionConsolaService, type MotivoSinAcceso } from '../nucleo/sesion-consola.service';
import { RUTA_CONSOLAS } from '../nucleo/rutas';
import { AvisoErrorComponent } from '../compartido/aviso-error/aviso-error.component';

const TEXTOS: Record<MotivoSinAcceso, { titulo: string; mensaje: string }> = {
  sin_sesion: {
    titulo: 'Entra con Google para usar las consolas',
    mensaje:
      'Las consolas usan tu sesión de Google de @revore.mx. Si entraste con correo y contraseña, ' +
      'vuelve a entrar con el botón de Google.',
  },
  sin_alta: {
    titulo: 'Tu usuario no tiene acceso a las consolas',
    mensaje: 'Tu cuenta no está dada de alta en las consolas. Pide el alta a quien las administra.',
  },
  inactivo: {
    titulo: 'Tu acceso a las consolas está desactivado',
    mensaje: 'Tu usuario está dado de baja en las consolas. Si es un error, pide que lo revisen.',
  },
  cliente: {
    titulo: 'La consola del cliente todavía no está disponible',
    mensaje: 'Por ahora las consolas son solo para CSAs y directores.',
  },
  error: {
    titulo: 'No se pudo verificar tu acceso',
    mensaje: 'La consulta a la base falló. Intenta de nuevo.',
  },
};

function esMotivo(valor: string | null): valor is MotivoSinAcceso {
  return valor !== null && Object.prototype.hasOwnProperty.call(TEXTOS, valor);
}

/** Para quien no tiene sesión de Supabase o fila activa en `consola_usuarios`. Fuera del guard. */
@Component({
  selector: 'app-sin-acceso',
  imports: [RouterLink, AvisoErrorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .sin-acceso {
      max-width: 640px;
      display: grid;
      gap: 12px;
    }
    .sin-acceso p {
      margin: 0;
      font-size: 14px;
    }
    .sin-acceso__acciones {
      display: flex;
      gap: 12px;
      margin-top: 8px;
    }
  `,
  template: `
    <article class="c-tarjeta sin-acceso">
      <h2 class="c-titulo-seccion">{{ texto().titulo }}</h2>
      <p>{{ texto().mensaje }}</p>
      @if (correo(); as c) {
        <p class="c-vacio">Entraste como {{ c }}.</p>
      }
      @if (motivo() === 'error' && error(); as e) {
        <app-aviso-error [error]="e" />
      }
      <div class="sin-acceso__acciones">
        @if (motivo() === 'sin_sesion') {
          <a class="c-boton" routerLink="/login">Ir al inicio de sesión</a>
        }
        @if (motivo() === 'error') {
          <button type="button" class="c-boton" (click)="reintentar()">Reintentar</button>
        }
        <a class="c-boton c-boton--secundario" routerLink="/dashboard/home">Volver al inicio</a>
      </div>
    </article>
  `,
})
export class SinAccesoComponent {
  private readonly sesion = inject(SesionConsolaService);
  private readonly router = inject(Router);

  protected readonly motivo = toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(
      map((params): MotivoSinAcceso => {
        const valor = params.get('motivo');
        return esMotivo(valor) ? valor : 'sin_alta';
      }),
    ),
    { initialValue: 'sin_alta' as MotivoSinAcceso },
  );

  protected readonly texto = computed(() => TEXTOS[this.motivo()]);
  protected readonly correo = this.sesion.correo;
  protected readonly error = this.sesion.errorAcceso;

  protected reintentar(): void {
    void this.router.navigateByUrl(RUTA_CONSOLAS);
  }
}
