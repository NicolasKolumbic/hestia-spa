import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ClientsService } from './clients-service';
import { Environment } from './environment';

describe('ClientsService', () => {
  let service: ClientsService;
  let httpMock: HttpTestingController;
  let apiUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ClientsService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ]
    });
    service = TestBed.inject(ClientsService);
    httpMock = TestBed.inject(HttpTestingController);
    apiUrl = TestBed.inject(Environment).apiUrl;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('passes empty body and withCredentials option on inactivateClient and activateClient', () => {
    const id = '11111111-1111-4111-8111-111111111111';

    service.inactivateClient(id).subscribe();
    const inactiveReq = httpMock.expectOne(`${apiUrl}/clients/${id}/inactive`);
    expect(inactiveReq.request.method).toBe('PUT');
    expect(inactiveReq.request.body).toEqual({});
    expect(inactiveReq.request.withCredentials).toBeTrue();
    inactiveReq.flush(null);

    service.activateClient(id).subscribe();
    const activeReq = httpMock.expectOne(`${apiUrl}/clients/${id}/active`);
    expect(activeReq.request.method).toBe('PUT');
    expect(activeReq.request.body).toEqual({});
    expect(activeReq.request.withCredentials).toBeTrue();
    activeReq.flush(null);
  });
});
