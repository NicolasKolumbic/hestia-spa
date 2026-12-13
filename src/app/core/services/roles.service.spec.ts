import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Environment } from './environment';
import { RolesService } from './roles.service';
import { RoleDto } from '@core/domain/dtos/role.dto';

describe('RolesService (HESTIA-BUG-040 caching)', () => {
  let service: RolesService;
  let httpMock: HttpTestingController;
  let rolesUrl: string;

  const mockRoles: RoleDto[] = [
    { id: 'role-1', name: 'OWNER', description: 'Owner role', permissions: [] },
    { id: 'role-2', name: 'GUEST', description: 'Guest role', permissions: [] },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(RolesService);
    httpMock = TestBed.inject(HttpTestingController);
    rolesUrl = `${TestBed.inject(Environment).apiUrl}/roles`;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('shares a single GET /roles HTTP request across concurrent and subsequent subscribers', () => {
    const results: RoleDto[][] = [];

    service.getAllRoles().subscribe((r) => results.push(r));
    service.getAllRoles().subscribe((r) => results.push(r));
    service.getAllRoles().subscribe((r) => results.push(r));

    const req = httpMock.expectOne(rolesUrl);
    expect(req.request.method).toBe('GET');
    expect(req.request.withCredentials).toBeTrue();
    req.flush(mockRoles);

    // Subsequent subscription after completion reuses the cached response.
    service.getAllRoles().subscribe((r) => results.push(r));
    httpMock.expectNone(rolesUrl);

    expect(results.length).toBe(4);
    for (const r of results) {
      expect(r).toEqual(mockRoles);
    }
  });

  it('clears cache on HTTP error so subsequent callers can retry', () => {
    let failed = false;
    service.getAllRoles().subscribe({
      error: () => {
        failed = true;
      },
    });

    const firstReq = httpMock.expectOne(rolesUrl);
    firstReq.flush('Server error', { status: 500, statusText: 'Server Error' });
    expect(failed).toBeTrue();

    let recovered: RoleDto[] | undefined;
    service.getAllRoles().subscribe((r) => {
      recovered = r;
    });

    const retryReq = httpMock.expectOne(rolesUrl);
    retryReq.flush(mockRoles);
    expect(recovered).toEqual(mockRoles);
  });

  it('refetches roles after invalidateCache() or forceRefresh=true', () => {
    service.getAllRoles().subscribe();
    httpMock.expectOne(rolesUrl).flush(mockRoles);

    service.invalidateCache();
    service.getAllRoles().subscribe();
    httpMock.expectOne(rolesUrl).flush(mockRoles);

    service.getAllRoles(true).subscribe();
    httpMock.expectOne(rolesUrl).flush(mockRoles);
  });
});
