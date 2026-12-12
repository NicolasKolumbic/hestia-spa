import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { Register } from './register';
import { AuthService } from '../../../core/services/auth.service';

describe('Register (HESTIA-BUG-017)', () => {
  let component: Register;
  let fixture: ComponentFixture<Register>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let router: Router;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'register',
    ]);

    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);

    fixture = TestBed.createComponent(Register);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and navigate to /auth/login upon successful registration', () => {
    authServiceSpy.register.and.returnValue(of({ id: 'user-new' }));

    const internal = component as unknown as {
      registerForm: { setValue: (v: unknown) => void };
      onSubmit: () => void;
    };
    internal.registerForm.setValue({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@hestia.io',
      password: 'Password123!',
    });
    internal.onSubmit();

    expect(authServiceSpy.register).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('exposes errorMessage signal when registration fails', () => {
    authServiceSpy.register.and.returnValue(
      throwError(() => ({ error: { message: 'El email ya está en uso.' } })),
    );

    const internal = component as unknown as {
      errorMessage: () => string | null;
      registerForm: { setValue: (v: unknown) => void };
      onSubmit: () => void;
    };
    internal.registerForm.setValue({
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@hestia.io',
      password: 'Password123!',
    });
    internal.onSubmit();

    expect(internal.errorMessage()).toBe('El email ya está en uso.');
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
