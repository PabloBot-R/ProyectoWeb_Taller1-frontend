import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthStateService } from '../services/auth-state.service';
import { API_URL } from '../api.config';

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStateService);
  const base = API_URL.replace(/\/+$/, '');
  const propia = req.url === base || req.url.startsWith(base + '/') || req.url.startsWith(base + '?');

  // Restaurar en el navegador antes de leer el token, aunque el layout aún no lo haya hecho.
  if (propia && !auth.usuarioActual()?.token) auth.restaurar();
  const sesion = auth.usuarioActual();
  const token = sesion?.token;
  const peticion = propia && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(peticion).pipe(
    catchError(e => {
      // Una respuesta atrasada no debe cerrar una sesión iniciada posteriormente.
      if (propia && token && e.status === 401 && auth.usuarioActual() === sesion) {
        auth.desconectar();
      }
      return throwError(() => e);
    })
  );
};
