import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth-interceptor';
import { AuthService } from './auth.service';
import { Environment } from './environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTestingController: HttpTestingController;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  const mockEnvironment = {
    apiUrl: 'http://localhost:3000/api',
    gatewayUrl: 'http://localhost:8081',
    isProduction: false,
  };

  beforeEach(() => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'clearLocalSession',
    ]);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: Environment, useValue: mockEnvironment },
        { provide: AuthService, useValue: authServiceSpy },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should set withCredentials to true for requests to environment.apiUrl', () => {
    http.get('http://localhost:3000/api/devices').subscribe();

    const req = httpTestingController.expectOne('http://localhost:3000/api/devices');
    expect(req.request.withCredentials).toBeTrue();
    req.flush([]);
  });

  it('should NOT set withCredentials for requests to environment.gatewayUrl', () => {
    http.get('http://localhost:8081/cameras/by-device/dev-1/stream').subscribe();

    const req = httpTestingController.expectOne('http://localhost:8081/cameras/by-device/dev-1/stream');
    expect(req.request.withCredentials).toBeFalse();
    req.flush({});
  });

  it('should NOT set withCredentials for external or asset requests', () => {
    http.get('/assets/i18n/es.json').subscribe();

    const req = httpTestingController.expectOne('/assets/i18n/es.json');
    expect(req.request.withCredentials).toBeFalse();
    req.flush({});
  });

  it('clears local session and redirects to /auth/login on 401 from private domain API (HESTIA-BUG-016)', () => {
    let capturedStatus = 0;
    http.get('http://localhost:3000/api/devices').subscribe({
      error: (err) => {
        capturedStatus = err.status;
      },
    });

    const req = httpTestingController.expectOne('http://localhost:3000/api/devices');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(capturedStatus).toBe(401);
    expect(authServiceSpy.clearLocalSession).toHaveBeenCalledWith(false);
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login'], {
      queryParams: { reason: 'session_expired' },
    });
  });

  it('does NOT trigger redirect loop on 401 from /auth/me or /auth/login (HESTIA-BUG-016)', () => {
    http.get('http://localhost:3000/api/auth/me').subscribe({
      error: () => {},
    });

    const req = httpTestingController.expectOne('http://localhost:3000/api/auth/me');
    req.flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.clearLocalSession).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
