import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { Observable, of } from 'rxjs';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { User } from '@core/domain/models/user';

describe('authGuard (HESTIA-BUG-016)', () => {
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'ensureSessionHydrated',
    ]);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });

    router = TestBed.inject(Router);
  });

  it('allows activation once ensureSessionHydrated resolves an authenticated user', (done) => {
    const hydratedUser = new User({
      requires2fa: false,
      id: 'user-1',
      email: 'ada@hestia.io',
      firstName: 'Ada',
      lastName: 'Lovelace',
      clients: [
        {
          clientId: '11111111-2222-4333-8444-555555555555',
          name: 'Hestia Home',
          cuit: '20-12345678-9',
          status: 'active',
          type: 'residential',
        },
      ],
    });
    authServiceSpy.ensureSessionHydrated.and.returnValue(of(hydratedUser));

    const result$ = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    ) as Observable<boolean | UrlTree>;

    result$.subscribe((allowed) => {
      expect(allowed).toBeTrue();
      expect(authServiceSpy.ensureSessionHydrated).toHaveBeenCalled();
      done();
    });
  });

  it('returns UrlTree to /auth/login when hydration fails or returns null', (done) => {
    authServiceSpy.ensureSessionHydrated.and.returnValue(of(null));

    const result$ = TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    ) as Observable<boolean | UrlTree>;

    result$.subscribe((outcome) => {
      expect(outcome instanceof UrlTree).toBeTrue();
      expect(router.serializeUrl(outcome as UrlTree)).toBe('/auth/login');
      done();
    });
  });
});
