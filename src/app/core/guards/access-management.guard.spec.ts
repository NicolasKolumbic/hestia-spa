import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { AccessManagmentService } from '@features/private/access-managment/services/access-managment.service';
import { accessManagementGuard } from './access-management.guard';

describe('accessManagementGuard', () => {
  let accessServiceSpy: jasmine.SpyObj<AccessManagmentService>;
  let router: Router;

  beforeEach(() => {
    accessServiceSpy = jasmine.createSpyObj<AccessManagmentService>('AccessManagmentService', [
      'hasHigherAccess',
    ]);

    TestBed.configureTestingModule({
      providers: [
        { provide: AccessManagmentService, useValue: accessServiceSpy },
      ],
    });
    router = TestBed.inject(Router);
  });

  const runGuard = () =>
    TestBed.runInInjectionContext(() =>
      accessManagementGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    ) as Observable<boolean | UrlTree>;

  it('allows activation when hasHigherAccess returns true', async () => {
    accessServiceSpy.hasHigherAccess.and.returnValue(of({ hasAccess: true }));

    const result = await firstValueFrom(runGuard());
    expect(result).toBeTrue();
  });

  it('redirects to /platform/dashboard when hasHigherAccess returns false', async () => {
    accessServiceSpy.hasHigherAccess.and.returnValue(of({ hasAccess: false }));

    const result = await firstValueFrom(runGuard());
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toBe('/platform/dashboard');
  });

  it('redirects to /platform/dashboard when hasHigherAccess fails', async () => {
    accessServiceSpy.hasHigherAccess.and.returnValue(throwError(() => new Error('HTTP 403')));

    const result = await firstValueFrom(runGuard());
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toBe('/platform/dashboard');
  });
});
