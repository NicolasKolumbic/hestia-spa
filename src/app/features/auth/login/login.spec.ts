import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Login } from './login';
import { AuthService } from '../../../core/services/auth.service';
import { LoggedResponseDto } from '@core/domain/dtos/logged-user-response.dto';

describe('Login (zoneless 2FA flow — HESTIA-BUG-015)', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  const mockUserResponse: LoggedResponseDto = {
    requires2fa: false,
    id: 'user-1',
    email: 'ada@hestia.io',
    firstName: 'Ada',
    lastName: 'Lovelace',
    clients: [
      {
        clientId: '11111111-2222-4333-8444-555555555555',
        name: 'Hestia Home',
        cuit: '20-12345678-9',
        status: 'active',
        type: 'residential',
      },
    ],
  };

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'login',
      'verify2fa',
      'setUser',
    ]);

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('switches to 2FA form reactively via signals, hydrates AuthService.setUser, and navigates to /platform/dashboard', () => {
    authServiceSpy.login.and.returnValue(
      of({
        ...mockUserResponse,
        requires2fa: true,
        temp_token: 'temp.challenge.jwt',
      }),
    );
    authServiceSpy.verify2fa.and.returnValue(
      of({ ...mockUserResponse, success: true }),
    );

    const internal = component as unknown as {
      show2fa: () => boolean;
      tempToken: () => string;
      loginForm: { setValue: (v: unknown) => void };
      twoFactorForm: { setValue: (v: unknown) => void };
      onSubmit: () => void;
      onVerify2fa: () => void;
    };

    internal.loginForm.setValue({
      email: 'ada@hestia.io',
      password: 'Password123!',
      remember: false,
    });
    internal.onSubmit();

    expect(internal.show2fa()).toBeTrue();
    expect(internal.tempToken()).toBe('temp.challenge.jwt');

    internal.twoFactorForm.setValue({ code: '123456' });
    internal.onVerify2fa();

    expect(authServiceSpy.verify2fa).toHaveBeenCalledWith(
      'temp.challenge.jwt',
      '123456',
    );
    expect(authServiceSpy.setUser).toHaveBeenCalledWith(
      jasmine.objectContaining({ id: 'user-1', email: 'ada@hestia.io' }),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/platform/dashboard']);
  });

  it('sets errorMessage signal when 2FA verification fails', () => {
    authServiceSpy.login.and.returnValue(
      of({
        ...mockUserResponse,
        requires2fa: true,
        temp_token: 'temp.challenge.jwt',
      }),
    );
    authServiceSpy.verify2fa.and.returnValue(
      throwError(() => new Error('Invalid code')),
    );

    const internal = component as unknown as {
      errorMessage: () => string | null;
      loginForm: { setValue: (v: unknown) => void };
      twoFactorForm: { setValue: (v: unknown) => void };
      onSubmit: () => void;
      onVerify2fa: () => void;
    };

    internal.loginForm.setValue({
      email: 'ada@hestia.io',
      password: 'Password123!',
      remember: false,
    });
    internal.onSubmit();
    internal.twoFactorForm.setValue({ code: '000000' });
    internal.onVerify2fa();

    expect(internal.errorMessage()).toBeTruthy();
    expect(authServiceSpy.setUser).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
