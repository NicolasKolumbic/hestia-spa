import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, Subject } from 'rxjs';
import { Environment } from './environment';
import { LoggedResponseDto } from '@core/domain/dtos/logged-user-response.dto';
import { User } from '@core/domain/models/user';
import { SessionStorageService } from './session-storage.service';
import { WebSocketService } from './websocket.service';
import { WindowService } from './window-service';

const ACTIVE_CLIENT_STORAGE_KEY = 'hestia_active_client_id';
const LOGOUT_BROADCAST_KEY = 'hestia_logout_at';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  readonly #http = inject(HttpClient);
  readonly #environment = inject(Environment);
  readonly #session = inject(SessionStorageService);
  readonly #ws = inject(WebSocketService);
  readonly #window = inject(WindowService);

  #user$ = new Subject<User | null>();
  #user: User | undefined;
  #activeClientId = signal<string | null>(null);
  #hydrationInFlight$: Observable<User | null> | null = null;

  get user$(): Observable<User | null> {
    return this.#user$.asObservable();
  }

  get user(): User {
    return this.#user!;
  }

  get activeClientId(): string | null {
    return this.#activeClientId() ?? this.#user?.clients?.[0]?.clientId ?? null;
  }

  readonly activeClientIdSignal = this.#activeClientId.asReadonly();

  constructor() {
    if (this.#session.has('user')) {
      const storedUser = this.#session.get<LoggedResponseDto>('user');
      if (storedUser) {
        this.#hydrateInMemoryUser(storedUser, false);
        this.#ws.connect();
      }
    } else {
      const persistedClientId = this.#readPersistedClientId();
      if (persistedClientId) {
        this.#activeClientId.set(persistedClientId);
      }
    }

    this.#registerCrossTabSync();
  }

  #registerCrossTabSync(): void {
    try {
      const nativeWindow = this.#window.nativeWindow;
      if (nativeWindow && typeof nativeWindow.addEventListener === 'function') {
        nativeWindow.addEventListener('storage', (event: StorageEvent) => {
          if (event.key === LOGOUT_BROADCAST_KEY && event.newValue) {
            this.clearLocalSession(false);
          }
        });
      }
    } catch {
      // Non-browser or restricted storage environments
    }
  }

  #readPersistedClientId(): string | null {
    const fromSession = this.#session.get<string>(ACTIVE_CLIENT_STORAGE_KEY);
    if (fromSession) {
      return fromSession;
    }
    try {
      return this.#window.nativeWindow?.localStorage?.getItem(ACTIVE_CLIENT_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  #persistActiveClientId(clientId: string | null): void {
    this.#activeClientId.set(clientId);
    if (clientId) {
      this.#session.set(ACTIVE_CLIENT_STORAGE_KEY, clientId);
      try {
        this.#window.nativeWindow?.localStorage?.setItem(ACTIVE_CLIENT_STORAGE_KEY, clientId);
      } catch {
        // Ignore storage quota / privacy mode errors
      }
    } else {
      this.#session.remove(ACTIVE_CLIENT_STORAGE_KEY);
      try {
        this.#window.nativeWindow?.localStorage?.removeItem(ACTIVE_CLIENT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }

  #resolveValidClientId(user: User): string | null {
    const allowedIds = (user.clients ?? []).map((client) => client.clientId);
    if (allowedIds.length === 0) {
      return null;
    }
    const candidate = this.#activeClientId() ?? this.#readPersistedClientId();
    if (candidate && allowedIds.includes(candidate)) {
      return candidate;
    }
    return allowedIds[0];
  }

  #hydrateInMemoryUser(profile: LoggedResponseDto, persistToSession: boolean): User {
    const normalized: LoggedResponseDto = {
      ...profile,
      id: profile.id ?? (profile as unknown as { userId?: string }).userId ?? '',
      clients: profile.clients ?? [],
    };
    const hydrated = new User(normalized);
    this.#user = hydrated;
    if (persistToSession) {
      this.#session.set('user', normalized);
    }
    this.#persistActiveClientId(this.#resolveValidClientId(hydrated));
    this.#user$.next(hydrated);
    return hydrated;
  }

  setActiveClientId(clientId: string): void {
    const allowedIds = (this.#user?.clients ?? []).map((client) => client.clientId);
    if (allowedIds.length > 0 && !allowedIds.includes(clientId)) {
      return;
    }
    this.#persistActiveClientId(clientId);
  }

  ensureSessionHydrated(): Observable<User | null> {
    if (this.#hydrationInFlight$) {
      return this.#hydrationInFlight$;
    }

    const request$ = this.getProfile().pipe(
      map((profile) => {
        if (!profile || (!profile.id && !(profile as unknown as { userId?: string }).userId)) {
          this.clearLocalSession(false);
          return null;
        }
        const hydrated = this.#hydrateInMemoryUser(profile, true);
        this.#ws.connect();
        return hydrated;
      }),
      catchError(() => {
        this.clearLocalSession(false);
        return of(null);
      }),
      finalize(() => {
        this.#hydrationInFlight$ = null;
      }),
      shareReplay(1),
    );

    this.#hydrationInFlight$ = request$;
    return request$;
  }

  login(credentials: { email: string; password: string }): Observable<LoggedResponseDto> {
    return this.#http.post<LoggedResponseDto>(`${this.#environment.apiUrl}/auth/login`, credentials);
  }

  verify2fa(token: string, code: string): Observable<LoggedResponseDto & { success?: boolean }> {
    return this.#http.post<LoggedResponseDto & { success?: boolean }>(
      `${this.#environment.apiUrl}/2fa/authenticate`,
      { token, code },
    );
  }

  register(data: any): Observable<any> {
    return this.#http.post(`${this.#environment.apiUrl}/auth/register`, data);
  }

  logout(): Observable<any> {
    return this.#http.post(`${this.#environment.apiUrl}/auth/logout`, {}).pipe(
      finalize(() => {
        this.clearLocalSession(true);
      }),
    );
  }

  clearLocalSession(broadcast = false): void {
    this.#session.remove('user');
    this.#persistActiveClientId(null);
    this.#user = undefined;
    this.#user$.next(null);
    this.#ws.disconnect();
    this.#ws.resetSession();

    if (broadcast) {
      try {
        this.#window.nativeWindow?.localStorage?.setItem(
          LOGOUT_BROADCAST_KEY,
          String(Date.now()),
        );
      } catch {
        // Ignore storage errors
      }
    }
  }

  generate2faSecret(): Observable<{ qrCode: string }> {
    return this.#http.post<{ qrCode: string }>(`${this.#environment.apiUrl}/2fa/generate`, {});
  }

  turnOn2fa(code: string): Observable<{ success: boolean }> {
    return this.#http.post<{ success: boolean }>(
      `${this.#environment.apiUrl}/2fa/turn-on`,
      { twoFactorAuthenticationCode: code },
    );
  }

  getProfile(): Observable<LoggedResponseDto> {
    return this.#http.get<LoggedResponseDto>(`${this.#environment.apiUrl}/auth/me`, {
      withCredentials: true,
    });
  }

  setUser(user: LoggedResponseDto): void {
    this.#ws.resetSession();
    this.#hydrateInMemoryUser(user, true);
    this.#ws.reconnect();
  }
}
