import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { Environment } from './environment';
import { SessionStorageService } from './session-storage.service';
import { WebSocketService } from './websocket.service';

describe('AuthService - WebSocket & Session Lifecycle (HESTIA-BUG-008)', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;
  let mockWsService: {
    connect: jasmine.Spy;
    disconnect: jasmine.Spy;
    reconnect: jasmine.Spy;
    resetSession: jasmine.Spy;
  };
  let mockSessionStorage: {
    has: jasmine.Spy;
    get: jasmine.Spy;
    set: jasmine.Spy;
    remove: jasmine.Spy;
  };

  beforeEach(() => {
    mockWsService = {
      connect: jasmine.createSpy('connect'),
      disconnect: jasmine.createSpy('disconnect'),
      reconnect: jasmine.createSpy('reconnect'),
      resetSession: jasmine.createSpy('resetSession'),
    };
    mockSessionStorage = {
      has: jasmine.createSpy('has').and.returnValue(false),
      get: jasmine.createSpy('get').and.returnValue(null),
      set: jasmine.createSpy('set'),
      remove: jasmine.createSpy('remove'),
    };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: WebSocketService, useValue: mockWsService },
        { provide: SessionStorageService, useValue: mockSessionStorage },
        {
          provide: Environment,
          useValue: { apiUrl: 'http://localhost:3000/api' },
        },
      ],
    });

    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('does NOT auto-connect WebSocket when no user session exists', () => {
    expect(mockWsService.connect).not.toHaveBeenCalled();
  });

  it('resets previous state and reconnects WebSocket on setUser', () => {
    const loggedUser = {
      userId: 'user-a',
      email: 'a@hestia.io',
      firstName: 'User',
      lastName: 'A',
      clients: [{ clientId: 'client-a', clientName: 'Tenant A' }],
    } as any;

    service.setUser(loggedUser);

    expect(mockWsService.resetSession).toHaveBeenCalledTimes(1);
    expect(mockSessionStorage.set).toHaveBeenCalledWith('user', loggedUser);
    expect(service.user).toBeDefined();
    expect(mockWsService.reconnect).toHaveBeenCalledTimes(1);
  });

  it('clears user, sessionStorage, disconnects WS, and resets realtime state on logout even if HTTP fails', () => {
    service.setUser({
      userId: 'user-a',
      email: 'a@hestia.io',
      firstName: 'User',
      lastName: 'A',
      clients: [],
    } as any);
    mockWsService.resetSession.calls.reset();

    service.logout().subscribe({
      error: () => {
        // Expected 401/error path still runs finalize()
      },
    });

    const req = httpMock.expectOne('http://localhost:3000/api/auth/logout');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(mockSessionStorage.remove).toHaveBeenCalledWith('user');
    expect(service.user).toBeUndefined();
    expect(mockWsService.disconnect).toHaveBeenCalledTimes(1);
    expect(mockWsService.resetSession).toHaveBeenCalledTimes(1);
  });
});
