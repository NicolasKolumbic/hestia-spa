import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { MessageService } from 'primeng/api';
import { DeviceDto } from '@core/domain/dtos/device.dto';
import { DeviceService } from '@core/services/device.service';
import { Button } from '@shared/components/button/button';
import { Dialog } from '@shared/components/dialog/dialog';
import { CameraPlayer } from './components/camera-player/camera-player';
import { CameraForm } from './components/camera-form/camera-form';

@Component({
  selector: 'app-security',
  standalone: true,
  imports: [CommonModule, CameraPlayer, Button, Dialog, CameraForm],
  templateUrl: './security.html',
  styleUrl: './security.css',
})
export class Security implements OnInit {
  readonly #deviceService = inject(DeviceService);
  readonly #destroyRef = inject(DestroyRef);
  readonly #messageService = inject(MessageService, { optional: true });

  readonly cameraDevices = this.#deviceService.cameraDevices;
  readonly showDialog = signal(false);
  readonly isSaving = signal(false);

  readonly totalCameras = computed<number>(() => this.cameraDevices().length);

  readonly onlineCameras = computed<number>(() =>
    this.cameraDevices().filter((c) => c.status === 'ONLINE').length
  );

  ngOnInit(): void {
    this.#deviceService
      .getAllDevices()
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe();
  }

  openAddCameraDialog(): void {
    this.showDialog.set(true);
  }

  cancelHandler(): void {
    this.showDialog.set(false);
  }

  confirmHandler(payload: Partial<DeviceDto> | undefined): void {
    if (!payload || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.#deviceService
      .createDevice(payload)
      .pipe(
        takeUntilDestroyed(this.#destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          this.showDialog.set(false);
          this.#messageService?.add({
            severity: 'success',
            summary: 'Cámara agregada',
            detail: 'La cámara se registró correctamente.',
          });
          this.#deviceService
            .getAllDevices()
            .pipe(takeUntilDestroyed(this.#destroyRef))
            .subscribe();
        },
        error: (err: HttpErrorResponse) => {
          const rawMessage = err?.error?.message;
          const detail = Array.isArray(rawMessage)
            ? rawMessage.join(', ')
            : typeof rawMessage === 'string' && rawMessage.trim().length > 0
              ? rawMessage
              : 'No se pudo registrar la cámara. Verificá los datos e intentá nuevamente.';

          this.#messageService?.add({
            severity: 'error',
            summary: 'Error al agregar cámara',
            detail,
          });
        },
      });
  }
}
