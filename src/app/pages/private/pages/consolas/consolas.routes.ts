import { Routes } from '@angular/router';
import { ShellConsolaComponent } from './shell/shell-consola.component';
import { consolaSesionGuard } from './nucleo/guards';

// Consolas del CSA y del Director: /dashboard/consolas.
// El shell envuelve todo. "sin-acceso" queda fuera del guard; lo demás exige
// sesión de Supabase y fila activa en consola_usuarios (consolaSesionGuard).
// Cada pantalla agrega además consolaRolGuard(...) con sus roles.
export const consolasRoutes: Routes = [
  {
    path: '',
    component: ShellConsolaComponent,
    children: [
      {
        path: 'sin-acceso',
        loadComponent: () => import('./sin-acceso/sin-acceso.component').then(c => c.SinAccesoComponent),
      },
      {
        path: '',
        canActivateChild: [consolaSesionGuard],
        children: [
          {
            path: '',
            pathMatch: 'full',
            loadComponent: () => import('./inicio/inicio-consola.component').then(c => c.InicioConsolaComponent),
          },
          // Fase 1: { path: 'csa/rutina', canActivate: [consolaRolGuard('csa', 'director')], loadComponent: … },
          { path: '**', redirectTo: '' },
        ],
      },
    ],
  },
];
