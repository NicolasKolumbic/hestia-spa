import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ZoneService } from './zone.service';
import { Environment } from './environment';
import { Zone } from '../domain/models/zone';

describe('ZoneService', () => {
  let service: ZoneService;
  let httpMock: HttpTestingController;
  let apiUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ZoneService);
    httpMock = TestBed.inject(HttpTestingController);
    apiUrl = TestBed.inject(Environment).apiUrl;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('normalizes backend AuditableEntity id into both id and zoneId on getAllZones', () => {
    let result: Zone[] = [];

    service.getAllZones().subscribe((zones) => {
      result = zones;
    });

    const req = httpMock.expectOne(`${apiUrl}/zones`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: '11111111-1111-4111-8111-111111111111',
        siteId: '22222222-2222-4222-8222-222222222222',
        name: 'Living',
        icon: 'weekend',
      },
    ]);

    expect(result.length).toBe(1);
    expect(result[0].id).toBe('11111111-1111-4111-8111-111111111111');
    expect(result[0].zoneId).toBe('11111111-1111-4111-8111-111111111111');
  });

  it('sends only whitelisted fields on createZone and normalizes the response', () => {
    let created: Zone | undefined;

    service.createZone({
      zoneId: null as unknown as string,
      siteId: '22222222-2222-4222-8222-222222222222',
      name: '  Oficina  ',
      icon: 'desk',
      deviceCount: 4,
      temp: 22,
      lightsOn: 1,
    } as Zone).subscribe((zone) => {
      created = zone;
    });

    const req = httpMock.expectOne(`${apiUrl}/zones`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Oficina',
      icon: 'desk',
    });

    req.flush({
      id: '33333333-3333-4333-8333-333333333333',
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Oficina',
      icon: 'desk',
    });

    expect(created?.id).toBe('33333333-3333-4333-8333-333333333333');
    expect(created?.zoneId).toBe('33333333-3333-4333-8333-333333333333');
  });

  it('resolves id on updateZone and avoids PUT /zones/undefined', () => {
    let updated: Zone | undefined;

    service.updateZone({
      id: '44444444-4444-4444-8444-444444444444',
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Cocina',
      icon: 'kitchen',
      deviceCount: 2,
    } as Zone).subscribe((zone) => {
      updated = zone;
    });

    const req = httpMock.expectOne(`${apiUrl}/zones/44444444-4444-4444-8444-444444444444`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Cocina',
      icon: 'kitchen',
    });

    req.flush({
      id: '44444444-4444-4444-8444-444444444444',
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Cocina',
      icon: 'kitchen',
    });

    expect(updated?.zoneId).toBe('44444444-4444-4444-8444-444444444444');
  });

  it('errors without issuing an HTTP request when updateZone or deleteZone has no identifier', () => {
    let updateErr: unknown;
    let deleteErr: unknown;

    service.updateZone({ name: 'Sin ID', siteId: 'site-1' } as Zone).subscribe({
      error: (err) => {
        updateErr = err;
      },
    });
    service.deleteZone('').subscribe({
      error: (err) => {
        deleteErr = err;
      },
    });

    expect(updateErr).toBeTruthy();
    expect(deleteErr).toBeTruthy();
    httpMock.expectNone(`${apiUrl}/zones/undefined`);
  });
});
