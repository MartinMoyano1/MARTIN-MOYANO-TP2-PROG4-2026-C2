import { Routes } from '@angular/router';
import { logueadoGuard } from './guards/logueado-guard';
import { adminGuard } from './guards/admin-guard';

// Sprint 3: solo se puede acceder estando logueado (guards).
// Todas las páginas se cargan con lazy loading.
export const routes: Routes = [
  {
    // Pantalla inicial: valida el token y redirige a publicaciones o al login
    path: 'cargando',
    loadComponent: () => import('./pages/cargando/cargando').then((m) => m.Cargando),
  },
  {
    path: 'auth',
    loadChildren: () => import('./auth/auth.routes'),
  },
  {
    path: 'publicaciones',
    canActivate: [logueadoGuard],
    loadComponent: () => import('./pages/publicaciones/publicaciones').then((m) => m.Publicaciones),
  },
  {
    path: 'publicaciones/:id',
    canActivate: [logueadoGuard],
    loadComponent: () =>
      import('./pages/publicacion-detalle/publicacion-detalle').then((m) => m.PublicacionDetalle),
  },
  {
    path: 'mi-perfil',
    canActivate: [logueadoGuard],
    loadComponent: () => import('./pages/mi-perfil/mi-perfil').then((m) => m.MiPerfil),
  },
  {
    // Sprint 4: solo administradores
    path: 'dashboard',
    canActivate: [logueadoGuard, adminGuard],
    loadChildren: () => import('./pages/dashboard/dashboard.routes'),
  },
  { path: '', redirectTo: 'cargando', pathMatch: 'full' },
  { path: '**', redirectTo: 'cargando' },
];
