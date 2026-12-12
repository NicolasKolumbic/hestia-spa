import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';
import { Environment } from './environment';

const AUTH_EXEMPT_PATH_FRAGMENTS = [
  '/auth/login',
  '/auth/me',
  '/auth/logout',
  '/auth/register',
  '/auth/google',
  '/2fa/authenticate',
];

function isAuthFlowEndpoint(url: string): boolean {
  return AUTH_EXEMPT_PATH_FRAGMENTS.some((fragment) => url.includes(fragment));
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const env = inject(Environment);

  // Only attach withCredentials: true to requests destined for hestia-web-api
  if (!req.url.startsWith(env.apiUrl)) {
    return next(req);
  }

  const authService = inject(AuthService);
  const router = inject(Router);

  const authReq = req.clone({
    withCredentials: true,
  });

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        !isAuthFlowEndpoint(req.url)
      ) {
        authService.clearLocalSession(false);
        const currentUrl = router.url ?? '';
        if (!currentUrl.startsWith('/auth/')) {
          void router.navigate(['/auth/login'], {
            queryParams: { reason: 'session_expired' },
          });
        }
      }
      return throwError(() => error);
    }),
  );
};
