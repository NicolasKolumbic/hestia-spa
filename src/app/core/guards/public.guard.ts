import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const publicGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.ensureSessionHydrated().pipe(
    map((user) => {
      if (user) {
        return router.createUrlTree(['/platform/dashboard']);
      }
      return true;
    }),
    catchError(() => of(true)),
  );
};
