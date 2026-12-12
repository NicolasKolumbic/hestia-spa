import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../../core/services/auth.service';
import { FloatLabelModule } from 'primeng/floatlabel';

@Component({
  selector: 'app-two-factor-setup',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    MessageModule,
    FloatLabelModule,
  ],
  template: `
    <div class="flex flex-col items-center justify-center p-6 gap-6">
      <h2 class="text-2xl font-bold">Configurar Autenticación de Doble Factor (2FA)</h2>

      @if (activated()) {
        <p-message
          severity="success"
          [text]="successMessage() ?? '¡2FA activado correctamente!'"
          styleClass="w-full max-w-sm"
        ></p-message>
      } @else if (loadingQr()) {
        <p>Cargando código QR...</p>
      } @else if (qrCodeUrl(); as qrUrl) {
        <div class="flex flex-col items-center gap-4">
          <p class="text-gray-600 text-center">
            Escanea el siguiente código QR con tu aplicación de autenticación (Google Authenticator, Authy, etc.):
          </p>
          <img [src]="qrUrl" alt="QR Code 2FA" class="border rounded-md shadow-sm p-2 bg-white" />
        </div>

        <form [formGroup]="setupForm" (ngSubmit)="onSetup()" class="w-full max-w-sm flex flex-col gap-4 mt-4">
          <div class="flex flex-col gap-2">
            <label for="code" class="block text-sm font-medium text-gray-700">Código de Verificación</label>
            <input
              pInputText
              id="code"
              formControlName="code"
              placeholder="123456"
              class="w-full"
              [class.ng-invalid]="setupForm.get('code')?.invalid && setupForm.get('code')?.touched"
            />
            @if (setupForm.get('code')?.invalid && setupForm.get('code')?.touched) {
              <small class="text-red-500 block">
                El código debe ser de 6 dígitos.
              </small>
            }
          </div>

          <p-button
            label="Activar 2FA"
            type="submit"
            [loading]="loading()"
            [disabled]="setupForm.invalid"
            styleClass="w-full"
          ></p-button>
        </form>
      }

      @if (errorMessage(); as err) {
        <p-message severity="error" [text]="err" styleClass="w-full max-w-sm"></p-message>
      }
    </div>
  `,
  styles: [],
})
export class TwoFactorSetupComponent implements OnInit {
  readonly #fb = inject(FormBuilder);
  readonly #authService = inject(AuthService);

  readonly qrCodeUrl = signal<string | null>(null);
  readonly loadingQr = signal(true);
  readonly loading = signal(false);
  readonly activated = signal(false);
  readonly successMessage = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  setupForm: FormGroup = this.#fb.group({
    code: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });

  ngOnInit(): void {
    this.loadQrCode();
  }

  loadQrCode(): void {
    this.loadingQr.set(true);
    this.errorMessage.set(null);

    this.#authService
      .generate2faSecret()
      .pipe(finalize(() => this.loadingQr.set(false)))
      .subscribe({
        next: (res: { qrCode: string }) => {
          this.qrCodeUrl.set(res.qrCode);
        },
        error: (err: unknown) => {
          this.errorMessage.set('Error generando el código QR.');
          console.error(err);
        },
      });
  }

  onSetup(): void {
    if (this.setupForm.valid) {
      this.loading.set(true);
      this.errorMessage.set(null);
      this.successMessage.set(null);

      const code = String(this.setupForm.value.code ?? '').trim();
      this.#authService
        .turnOn2fa(code)
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: () => {
            this.activated.set(true);
            this.successMessage.set('¡2FA activado correctamente!');
            this.qrCodeUrl.set(null);
          },
          error: (err: unknown) => {
            this.errorMessage.set('Código inválido o error al activar.');
            console.error(err);
          },
        });
    } else {
      this.setupForm.markAllAsTouched();
    }
  }
}
