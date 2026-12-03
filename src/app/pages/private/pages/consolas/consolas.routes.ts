import { Routes } from '@angular/router';
import { ShellConsolaComponent } from './shell/shell-consola.component';
import { consolaRolGuard, consolaSesionGuard } from './nucleo/guards';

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
          // Mientras no exista el portafolio del director (fase 5), los dos roles empiezan en la rutina.
          { path: '', pathMatch: 'full', redirectTo: 'csa/rutina' },
          {
            path: 'csa/rutina',
            canActivate: [consolaRolGuard('csa', 'director')],
            loadComponent: () => import('./csa/rutina/rutina.component').then(c => c.RutinaComponent),
          },
          {
            path: 'csa/propuestas',
            canActivate: [consolaRolGuard('csa', 'director')],
            loadComponent: () =>
              import('./csa/propuestas/propuestas.component').then(c => c.PropuestasComponent),
          },
          {
            path: 'csa/compromisos',
            canActivate: [consolaRolGuard('csa', 'director')],
            loadComponent: () =>
              import('./csa/compromisos/compromisos.component').then(c => c.CompromisosComponent),
          },
          {
            path: 'director/estadisticas',
            canActivate: [consolaRolGuard('director')],
            loadComponent: () =>
              import('./director/estadisticas/estadisticas.component').then(c => c.EstadisticasComponent),
          },
          {
            path: 'director/configuracion',
            canActivate: [consolaRolGuard('director')],
            loadComponent: () =>
              import('./director/configuracion/configuracion.component').then(c => c.ConfiguracionComponent),
          },
          { path: '**', redirectTo: '' },
        ],
      },
    ],
  },
];
