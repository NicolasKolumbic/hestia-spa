import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { DeviceTypeService } from './device-type.service';
import { Environment } from './environment';
import { DeviceType } from '../domain/models/device-type';

describe('DeviceTypeService', () => {
  let service: DeviceTypeService;
  let httpMock: HttpTestingController;
  let apiUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ]
    });
    service = TestBed.inject(DeviceTypeService);
    httpMock = TestBed.inject(HttpTestingController);
    apiUrl = TestBed.inject(Environment).apiUrl;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('normalizes backend AuditableEntity id into id and deviceTypeId on findAll', () => {
    let items: DeviceType[] = [];

    service.findAll().subscribe((types) => {
      items = types;
    });

    const req = httpMock.expectOne(`${apiUrl}/device-types`);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
        code: 'LIGHT_DIMMER',
        name: 'Luz Dimerizable',
        defaultChannelCount: 1,
      },
    ]);

    expect(items.length).toBe(1);
    expect(items[0].id).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
    expect(items[0].deviceTypeId).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  });
});
