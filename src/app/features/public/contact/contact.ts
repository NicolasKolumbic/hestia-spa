import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Dropdown } from '@shared/components/dropdown/dropdown';
import { DropdownOption } from '@shared/abstractions/dropdown/dropdown-option';

@Component({
  selector: 'app-contact',
  imports: [
    CommonModule, ReactiveFormsModule, ButtonModule,
    InputTextModule, TextareaModule, Dropdown, ToastModule
  ],
  providers: [MessageService],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  contactForm: FormGroup;
  loading = signal(false);
  #destroyRef = inject(DestroyRef);
  #submitTimer?: ReturnType<typeof setTimeout>;

  // Opciones de "Intención"
  subjects: DropdownOption[] = [
    { label: 'Quiero domotizar mi casa', value: 'sales_b2c' },
    { label: 'Soy desarrollador/constructor (B2B)', value: 'sales_b2b' },
    { label: 'Soporte Técnico', value: 'support' },
    { label: 'Prensa o Alianzas', value: 'pr' }
  ];

  constructor(private fb: FormBuilder, private messageService: MessageService) {
    this.contactForm = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      subject: [null, Validators.required], // Dropdown
      message: ['', [Validators.required, Validators.minLength(10)]]
    });

    this.#destroyRef.onDestroy(() => {
      if (this.#submitTimer) {
        clearTimeout(this.#submitTimer);
        this.#submitTimer = undefined;
      }
    });
  }

  onSubmit(): void {
    if (this.contactForm.valid) {
      if (this.loading()) return;
      this.loading.set(true);

      // Simulación de envío API
      this.#submitTimer = setTimeout(() => {
        this.#submitTimer = undefined;
        this.loading.set(false);
        this.messageService.add({ severity: 'success', summary: 'Mensaje Enviado', detail: 'Un especialista de Hestia te contactará pronto.' });
        this.contactForm.reset();
      }, 1500);
    } else {
      this.contactForm.markAllAsTouched();
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Por favor completa los campos requeridos.' });
    }
  }
}

