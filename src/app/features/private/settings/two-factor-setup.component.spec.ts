import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TwoFactorSetupComponent } from './two-factor-setup.component';
import { AuthService } from '../../../core/services/auth.service';

describe('TwoFactorSetupComponent (zoneless — HESTIA-BUG-015)', () => {
  let component: TwoFactorSetupComponent;
  let fixture: ComponentFixture<TwoFactorSetupComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj<AuthService>('AuthService', [
      'generate2faSecret',
      'turnOn2fa',
    ]);
    authServiceSpy.generate2faSecret.and.returnValue(
      of({ qrCode: 'data:image/png;base64,MOCKQR' }),
    );
    authServiceSpy.turnOn2fa.and.returnValue(of({ success: true }));

    await TestBed.configureTestingModule({
      imports: [TwoFactorSetupComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthService, useValue: authServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TwoFactorSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads QR code into signal on init and clears loadingQr', () => {
    expect(component.loadingQr()).toBeFalse();
    expect(component.qrCodeUrl()).toBe('data:image/png;base64,MOCKQR');
    expect(component.activated()).toBeFalse();
  });

  it('activates 2FA via signals without reverting to loading QR state', () => {
    component.setupForm.setValue({ code: '654321' });
    component.onSetup();

    expect(authServiceSpy.turnOn2fa).toHaveBeenCalledWith('654321');
    expect(component.loading()).toBeFalse();
    expect(component.activated()).toBeTrue();
    expect(component.successMessage()).toBe('¡2FA activado correctamente!');
    expect(component.qrCodeUrl()).toBeNull();
  });

  it('surfaces errorMessage signal when activation fails', () => {
    authServiceSpy.turnOn2fa.and.returnValue(
      throwError(() => new Error('Wrong authentication code')),
    );
    component.setupForm.setValue({ code: '000000' });
    component.onSetup();

    expect(component.loading()).toBeFalse();
    expect(component.activated()).toBeFalse();
    expect(component.errorMessage()).toBe('Código inválido o error al activar.');
  });
});
