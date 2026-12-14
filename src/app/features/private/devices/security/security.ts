import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { DeviceDto } from '@core/domain/dtos/device.dto';
import { Device } from '@core/domain/models/device';
import { DeviceService } from '@core/services/device.service';
import { Button } from '@shared/components/button/button';
import { Dialog } from '@shared/components/dialog/dialog';
import { CameraPlayer } from './components/camera-player/camera-player';
import { CameraForm } from './components/camera-form/camera-form';

@Component({
  selector: 'app-security',
  standalone: true,
  imports: [CommonModule, CameraPlayer, Button, Dialog, CameraForm, ConfirmDialogModule, TooltipModule],
  providers: [ConfirmationService],
  templateUrl: './security.html',
  styleUrl: './security.css',
})
export class Security implements OnInit {
  readonly #deviceService = inject(DeviceService);
  readonly #destroyRef = inject(DestroyRef);
  readonly #confirmationService = inject(ConfirmationService);
  readonly #messageService = inject(MessageService, { optional: true });

  readonly cameraDevices = this.#deviceService.cameraDevices;
  readonly selectedCamera = signal<Device | null>(null);
  readonly showDialog = signal(false);
  readonly isSaving = signal(false);
  readonly isDeletingId = signal<string | null>(null);

  readonly dialogTitle = computed<string>(() =>
    this.selectedCamera() ? 'Editar cámara' : 'Agregar cámara'
  );

  readonly dialogConfirmLabel = computed<string>(() =>
    this.selectedCamera() ? 'Guardar cambios' : 'Guardar'
  );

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
    this.selectedCamera.set(null);
    this.showDialog.set(true);
  }

  openEditCameraDialog(camera: Device): void {
    this.selectedCamera.set(camera);
    this.showDialog.set(true);
  }

  cancelHandler(): void {
    this.showDialog.set(false);
    this.selectedCamera.set(null);
  }

  confirmHandler(payload: Partial<DeviceDto> | undefined): void {
    if (!payload || this.isSaving()) {
      return;
    }

    const editingCamera = this.selectedCamera();
    this.isSaving.set(true);

    const request$ = editingCamera
      ? this.#deviceService.updateDevice(editingCamera.id, payload)
      : this.#deviceService.createDevice(payload);

    request$
      .pipe(
        takeUntilDestroyed(this.#destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: () => {
          this.showDialog.set(false);
          this.selectedCamera.set(null);
          this.#messageService?.add({
            severity: 'success',
            summary: editingCamera ? 'Cámara actualizada' : 'Cámara agregada',
            detail: editingCamera
              ? 'Los datos de la cámara se actualizaron correctamente.'
              : 'La cámara se registró correctamente.',
          });
          this.#deviceService
            .getAllDevices()
            .pipe(takeUntilDestroyed(this.#destroyRef))
            .subscribe();
        },
        error: (err: HttpErrorResponse) => {
          const detail = this.#extractErrorMessage(
            err,
            editingCamera
              ? 'No se pudo actualizar la cámara. Verificá los datos e intentá nuevamente.'
              : 'No se pudo registrar la cámara. Verificá los datos e intentá nuevamente.',
          );

          this.#messageService?.add({
            severity: 'error',
            summary: editingCamera ? 'Error al actualizar cámara' : 'Error al agregar cámara',
            detail,
          });
        },
      });
  }

  confirmDeleteCamera(camera: Device): void {
    if (this.isDeletingId()) {
      return;
    }

    this.#confirmationService.confirm({
      header: 'Eliminar cámara',
      message: `¿Estás seguro de eliminar "${camera.name}"? Se cerrarán las transmisiones en vivo activas asociadas a esta cámara.`,
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.deleteCamera(camera);
      },
    });
  }

  deleteCamera(camera: Device): void {
    if (this.isDeletingId()) {
      return;
    }

    this.isDeletingId.set(camera.id);
    this.#deviceService
      .deleteDevice(camera.id)
      .pipe(
        takeUntilDestroyed(this.#destroyRef),
        finalize(() => this.isDeletingId.set(null)),
      )
      .subscribe({
        next: () => {
          this.#messageService?.add({
            severity: 'success',
            summary: 'Cámara eliminada',
            detail: `La cámara "${camera.name}" se eliminó correctamente.`,
          });
        },
        error: (err: HttpErrorResponse) => {
          const detail = this.#extractErrorMessage(
            err,
            `No se pudo eliminar la cámara "${camera.name}".`,
          );
          this.#messageService?.add({
            severity: 'error',
            summary: 'Error al eliminar cámara',
            detail,
          });
        },
      });
  }

  #extractErrorMessage(err: HttpErrorResponse, fallback: string): string {
    const rawMessage = err?.error?.message;
    if (Array.isArray(rawMessage)) {
      return rawMessage.join(', ');
    }
    if (typeof rawMessage === 'string' && rawMessage.trim().length > 0) {
      return rawMessage;
    }
    return fallback;
  }
}
