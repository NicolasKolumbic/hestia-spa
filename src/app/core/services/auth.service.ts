import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { finalize, Observable, Subject } from 'rxjs';
import { Environment } from './environment';
import { LoggedResponseDto } from '@core/domain/dtos/logged-user-response.dto';
import { User } from '@core/domain/models/user';
import { SessionStorageService } from './session-storage.service';
import { WebSocketService } from './websocket.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  readonly #http = inject(HttpClient);
  readonly #environment = inject(Environment);
  readonly #session = inject(SessionStorageService);
  readonly #ws = inject(WebSocketService);

  #user$ = new Subject<User>();
  #user: User | undefined;

  get user$(): Observable<User> {
    return this.#user$.asObservable();
  }

  get user(): User {
    return this.#user!;
  }

  constructor() {
    if (this.#session.has('user')) {
      this.#user = new User(this.#session.get('user')!);
      this.#ws.connect();
    }
  }

  login(credentials: { email: string; password: string }): Observable<LoggedResponseDto> {
    return this.#http.post<LoggedResponseDto>(`${this.#environment.apiUrl}/auth/login`, credentials);
  }

  verify2fa(token: string, code: string): Observable<LoggedResponseDto & { success?: boolean }> {
    return this.#http.post<LoggedResponseDto & { success?: boolean }>(
      `${this.#environment.apiUrl}/2fa/authenticate`,
      { token, code }
    );
  }

  register(data: any): Observable<any> {
    return this.#http.post(`${this.#environment.apiUrl}/auth/register`, data);
  }

  logout(): Observable<any> {
    return this.#http.post(`${this.#environment.apiUrl}/auth/logout`, {}).pipe(
      finalize(() => {
        this.clearLocalSession();
      })
    );
  }

  clearLocalSession(): void {
    this.#session.remove('user');
    this.#user = undefined;
    this.#ws.disconnect();
    this.#ws.resetSession();
  }

  generate2faSecret(): Observable<{ qrCode: string }> {
    return this.#http.post<{ qrCode: string }>(`${this.#environment.apiUrl}/2fa/generate`, {});
  }

  turnOn2fa(code: string): Observable<{ success: boolean }> {
    return this.#http.post<{ success: boolean }>(
      `${this.#environment.apiUrl}/2fa/turn-on`,
      { twoFactorAuthenticationCode: code }
    );
  }

  getProfile(): Observable<any> {
    return this.#http.get(`${this.#environment.apiUrl}/auth/me`, { withCredentials: true });
  }

  setUser(user: LoggedResponseDto): void {
    this.#ws.resetSession();
    this.#session.set('user', user);
    this.#user = new User(user);
    this.#user$.next(this.#user);
    this.#ws.reconnect();
  }
}
