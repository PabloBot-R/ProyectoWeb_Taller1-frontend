import { Routes } from '@angular/router';
import { AsignacionesComponent } from './features/asignaciones/asignaciones.component';

import { MainLayoutComponent } from './layout/main-layout/main-layout.component';
import { PlaceholderComponent } from './shared/components/placeholder/placeholder.component';
import { PersonalComponent } from './features/personal/personal.component';
import { CatalogoComponent } from './features/catalogos/catalogo/catalogo.component';
import { AreasComponent } from './features/areas/areas.component';
import { EditorialesComponent } from './features/editoriales/editoriales.component';

import {
  ROLES,
  MENUS,
  TIPOS,
  AUTORES
} from './features/catalogos/catalogos.config';

export const routes: Routes = [
  {
    path: '',
    component: MainLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'buscar' },
      { path: 'buscar', loadComponent: () => import('./features/buscar/buscar.component').then(m => m.BuscarComponent) },
      { path: 'prestamos', loadComponent: () => import('./features/circulacion/circulacion.component').then(m => m.CirculacionComponent), data: { modo: 'prestamos' } },
      { path: 'devoluciones', loadComponent: () => import('./features/circulacion/circulacion.component').then(m => m.CirculacionComponent), data: { modo: 'devoluciones' } },
      { path: 'anular-devoluciones', loadComponent: () => import('./features/circulacion/circulacion.component').then(m => m.CirculacionComponent), data: { modo: 'anular-devoluciones' } },
      { path: 'menu-procesos', component: AsignacionesComponent, data: { asignacion: { ruta: 'menu-procesos', titulo: 'Asignar procesos a un menú', izquierda: 'Menús', derecha: 'Procesos' } } },
      { path: 'rol-menus', component: AsignacionesComponent, data: { asignacion: { ruta: 'rol-menus', titulo: 'Asignar menús a un rol', izquierda: 'Roles', derecha: 'Menús' } } },
      { path: 'usuario-roles', component: AsignacionesComponent, data: { asignacion: { ruta: 'usuario-roles', titulo: 'Asignar roles a un usuario', izquierda: 'Usuarios', derecha: 'Roles' } } },
      { path: 'roles', component: CatalogoComponent, data: { config: ROLES } },
      { path: 'menus', component: CatalogoComponent, data: { config: MENUS } },
      {
        path: 'personal',
        component: PersonalComponent
      },
      {
        path: 'areas',
        component: AreasComponent
      },
      {
        path: 'editoriales',
        component: EditorialesComponent
      },
      {
        path: 'tipos',
        component: CatalogoComponent,
        data: { config: TIPOS }
      },
      {
        path: 'autores',
        component: CatalogoComponent,
        data: { config: AUTORES }
      },
      { path: 'textos', loadComponent: () => import('./features/textos/textos.component').then(m => m.TextosComponent) },

      { path: 'ejemplares', loadComponent: () => import('./features/ejemplares/ejemplares.component').then(m => m.EjemplaresComponent) },
      {

        path: '**',
        component: PlaceholderComponent
      }
    ]
  }
];