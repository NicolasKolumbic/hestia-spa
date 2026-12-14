import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SpaceService } from './space.service';
import { Environment } from './environment';

describe('SpaceService', () => {
  let service: SpaceService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Environment, useValue: { apiUrl: 'http://localhost:3000/api' } },
      ],
    });
    service = TestBed.inject(SpaceService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should DELETE site and emit sitesChanged$', () => {
    let changedCount = 0;
    const sub = service.sitesChanged$.subscribe(() => {
      changedCount++;
    });

    service.delete('site-123').subscribe();
    const req = httpMock.expectOne('http://localhost:3000/api/sites/site-123');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    expect(changedCount).toBe(1);
    sub.unsubscribe();
  });
});
