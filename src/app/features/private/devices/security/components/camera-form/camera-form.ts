import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DeviceDto } from '@core/domain/dtos/device.dto';
import { DeviceType } from '@core/domain/models/device-type';
import { DeviceTypeService } from '@core/services/device-type.service';
import { GatewayService, GatewaySummary } from '@core/services/gateway.service';
import { SpaceService, ZoneService } from '@core/index';
import { DialogContent } from '@shared/abstractions/dialog/dialog-content';
import { DropdownOption } from '@shared/abstractions/dropdown/dropdown-option';
import { Dropdown } from '@shared/components/dropdown/dropdown';
import { FloatLabelInput } from '@shared/components/float-label-input/float-label-input';
import { MessageService } from 'primeng/api';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'hta-camera-form',
  imports: [ReactiveFormsModule, FloatLabelInput, Dropdown],
  templateUrl: './camera-form.html',
  styleUrl: './camera-form.css',
})
export class CameraForm implements DialogContent {
  readonly #formBuilder = inject(FormBuilder);
  readonly #spaceService = inject(SpaceService);
  readonly #deviceTypeService = inject(DeviceTypeService);
  readonly #zoneService = inject(ZoneService);
  readonly #gatewayService = inject(GatewayService);
  readonly #messageService = inject(MessageService, { optional: true });

  readonly #activeSiteId = signal<string | null>(null);
  readonly #gateways = signal<GatewaySummary[]>([]);

  readonly deviceTypeOptions = signal<DropdownOption[]>([]);
  readonly zoneOptions = signal<DropdownOption[]>([]);
  readonly activeSiteName = signal<string>('');

  readonly gatewayOptions = computed<DropdownOption[]>(() => {
    const siteId = this.#activeSiteId();
    const filtered = siteId
      ? this.#gateways().filter((gw) => gw.siteId === siteId)
      : this.#gateways();

    return filtered.map((gw) => ({
      value: gw.id,
      label: `${gw.name} (${this.#formatGatewayStatus(gw.status)})`,
    }));
  });

  readonly cameraForm: FormGroup;

  constructor() {
    this.cameraForm = this.#formBuilder.group({
      name: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)]],
      deviceTypeId: ['', Validators.required],
      gatewayId: [''],
      zoneId: [''],
      manufacturer: ['', Validators.maxLength(120)],
      model: ['', Validators.maxLength(120)],
      serialNumber: ['', Validators.maxLength(120)],
      siteId: ['', Validators.required],
    });

    this.#spaceService.selectedSite$.pipe(takeUntilDestroyed()).subscribe((site) => {
      const siteId = site?.siteId ?? '';
      this.#activeSiteId.set(siteId || null);
      this.activeSiteName.set(site?.name ?? '');
      this.cameraForm.get('siteId')?.setValue(siteId);
      this.#syncGatewaySelection();
    });

    this.#deviceTypeService
      .findAll()
      .pipe(
        takeUntilDestroyed(),
        catchError(() => {
          this.#messageService?.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo cargar la lista de tipos de cámara.',
          });
          return of([] as DeviceType[]);
        }),
      )
      .subscribe((deviceTypes) => {
        const cameraTypes = deviceTypes.filter((dt) => this.#isCameraDeviceType(dt));
        const effectiveTypes = cameraTypes.length > 0 ? cameraTypes : deviceTypes;

        const options: DropdownOption[] = effectiveTypes.map((dt) => ({
          value: dt.id ?? dt.deviceTypeId,
          label: dt.name,
        }));
        this.deviceTypeOptions.set(options);

        const currentValue = this.cameraForm.get('deviceTypeId')?.value;
        if (!currentValue && options.length === 1) {
          this.cameraForm.get('deviceTypeId')?.setValue(options[0].value);
        }
      });

    this.#zoneService
      .getAllZones()
      .pipe(
        takeUntilDestroyed(),
        catchError(() => {
          this.#messageService?.add({
            severity: 'error',
            summary: 'Error',
            detail: 'No se pudo cargar la lista de espacios.',
          });
          return of([]);
        }),
      )
      .subscribe((zones) => {
        this.zoneOptions.set(
          zones.map((zone) => ({
            value: zone.id ?? zone.zoneId,
            label: zone.name,
          })),
        );
      });

    this.#gatewayService
      .findAll()
      .pipe(
        takeUntilDestroyed(),
        catchError(() => {
          this.#messageService?.add({
            severity: 'warn',
            summary: 'Aviso',
            detail: 'No se pudo cargar la lista de gateways disponibles.',
          });
          return of([] as GatewaySummary[]);
        }),
      )
      .subscribe((gateways) => {
        this.#gateways.set(gateways);
        this.#syncGatewaySelection();
      });
  }

  getForm(): FormGroup {
    return this.cameraForm;
  }

  isInvalid(): boolean {
    return this.cameraForm.invalid;
  }

  getData<T>(): T {
    const raw = this.cameraForm.value;
    const payload: Partial<DeviceDto> = {
      name: this.#trimOrEmpty(raw.name),
      deviceTypeId: this.#trimOrEmpty(raw.deviceTypeId),
      siteId: this.#trimOrEmpty(raw.siteId),
    };

    const gatewayId = this.#trimOrEmpty(raw.gatewayId);
    if (gatewayId) {
      payload.gatewayId = gatewayId;
    }

    const zoneId = this.#trimOrEmpty(raw.zoneId);
    if (zoneId) {
      payload.zoneId = zoneId;
    }

    const manufacturer = this.#trimOrEmpty(raw.manufacturer);
    if (manufacturer) {
      payload.manufacturer = manufacturer;
    }

    const model = this.#trimOrEmpty(raw.model);
    if (model) {
      payload.model = model;
    }

    const serialNumber = this.#trimOrEmpty(raw.serialNumber);
    if (serialNumber) {
      payload.serialNumber = serialNumber;
    }

    return payload as T;
  }

  #isCameraDeviceType(deviceType: DeviceType): boolean {
    const code = deviceType.code?.toUpperCase() ?? '';
    const hasStreams = Array.isArray(deviceType.capabilities?.streams) && deviceType.capabilities.streams.length > 0;
    return code.includes('CAMERA') || hasStreams;
  }

  #syncGatewaySelection(): void {
    const options = this.gatewayOptions();
    const control = this.cameraForm.get('gatewayId');
    if (!control) {
      return;
    }

    const currentValue = control.value;
    if (currentValue && !options.some((opt) => opt.value === currentValue)) {
      control.setValue('');
    }

    if (!control.value && options.length === 1) {
      control.setValue(options[0].value);
    }
  }

  #formatGatewayStatus(status: GatewaySummary['status']): string {
    switch (status) {
      case 'ONLINE':
        return 'En línea';
      case 'OFFLINE':
        return 'Desconectado';
      default:
        return 'Error';
    }
  }

  #trimOrEmpty(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
  }
}
