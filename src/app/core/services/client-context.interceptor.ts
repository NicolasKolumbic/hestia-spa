import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from './auth.service';
import { Environment } from './environment';

export const clientContextInterceptor: HttpInterceptorFn = (req, next) => {
  const env = inject(Environment);

  // Only attach X-Client-Id to requests destined for hestia-web-api
  if (!req.url.startsWith(env.apiUrl)) {
    return next(req);
  }

  if (req.headers.has('x-client-id')) {
    return next(req);
  }

  const auth = inject(AuthService);
  const clientId =
    auth.activeClientId ?? auth.user?.clients?.[0]?.clientId ?? null;

  if (clientId) {
    const modifiedReq = req.clone({
      headers: req.headers.set('x-client-id', clientId),
    });

    return next(modifiedReq);
  }

  return next(req);
};
