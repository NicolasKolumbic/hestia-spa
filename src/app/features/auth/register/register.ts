import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { AuthService } from '../../../core/services/auth.service';
import { FloatLabelModule } from 'primeng/floatlabel';
import { MessageModule } from 'primeng/message';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    FloatLabelModule,
    PasswordModule,
    CheckboxModule,
    RouterLink,
    MessageModule,
  ],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  readonly #formBuilder = inject(FormBuilder);
  readonly #authService = inject(AuthService);
  readonly #router = inject(Router);

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected registerForm: FormGroup = this.#formBuilder.group({
    firstName: ['', [Validators.required]],
    lastName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected onSubmit(): void {
    if (this.registerForm.valid) {
      this.errorMessage.set(null);
      this.loading.set(true);
      this.#authService
        .register(this.registerForm.value)
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: () => {
            void this.#router.navigate(['/auth/login']);
          },
          error: (err) => {
            console.error('Registration failed', err);
            const serverMessage = err?.error?.message;
            this.errorMessage.set(
              typeof serverMessage === 'string' && serverMessage.length > 0
                ? serverMessage
                : 'No fue posible completar el registro. Verifica tus datos e intenta nuevamente.',
            );
          },
        });
    } else {
      this.registerForm.markAllAsTouched();
    }
  }
}
