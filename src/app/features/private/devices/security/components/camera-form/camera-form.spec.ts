import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { BehaviorSubject, of } from 'rxjs';
import { CameraForm } from './camera-form';
import { DeviceTypeService } from '@core/services/device-type.service';
import { GatewayService, GatewaySummary } from '@core/services/gateway.service';
import { SpaceService, ZoneService } from '@core/index';
import { DeviceType } from '@core/domain/models/device-type';
import { DeviceDto } from '@core/domain/dtos/device.dto';
import { Device } from '@core/domain/models/device';

describe('CameraForm', () => {
  let component: CameraForm;
  let fixture: ComponentFixture<CameraForm>;

  const siteSubject = new BehaviorSubject<any>({
    siteId: 'site-1',
    name: 'Casa Rosario',
  });

  const mockDeviceTypes: DeviceType[] = [
    new DeviceType('dt-light', 'LIGHT_RGB', 'Luz RGB', 1, { channels: ['LIGHT'] }, 'dt-light'),
    new DeviceType('dt-cam', 'IP_CAMERA_RTSP', 'Cámara IP RTSP', 1, { streams: ['rtsp'] }, 'dt-cam'),
  ];

  const mockGateways: GatewaySummary[] = [
    { id: 'gw-1', siteId: 'site-1', name: 'Gateway Casa', status: 'ONLINE' },
    { id: 'gw-2', siteId: 'site-2', name: 'Gateway Oficina', status: 'OFFLINE' },
  ];

  const mockZones = [
    { id: 'zone-1', zoneId: 'zone-1', siteId: 'site-1', name: 'Living' },
  ];

  beforeEach(async () => {
    siteSubject.next({ siteId: 'site-1', name: 'Casa Rosario' });

    await TestBed.configureTestingModule({
      imports: [CameraForm],
      providers: [
        provideZonelessChangeDetection(),
        { provide: SpaceService, useValue: { selectedSite$: siteSubject.asObservable() } },
        { provide: DeviceTypeService, useValue: { findAll: jasmine.createSpy('findAll').and.returnValue(of(mockDeviceTypes)) } },
        { provide: GatewayService, useValue: { findAll: jasmine.createSpy('findAll').and.returnValue(of(mockGateways)) } },
        { provide: ZoneService, useValue: { getAllZones: jasmine.createSpy('getAllZones').and.returnValue(of(mockZones)) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CameraForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should filter camera device types and auto-select when only one exists', () => {
    expect(component.deviceTypeOptions()).toEqual([
      { value: 'dt-cam', label: 'Cámara IP RTSP' },
    ]);
    expect(component.cameraForm.get('deviceTypeId')?.value).toBe('dt-cam');
  });

  it('should filter gateways by active site and auto-select single gateway', () => {
    expect(component.gatewayOptions()).toEqual([
      { value: 'gw-1', label: 'Gateway Casa (En línea)' },
    ]);
    expect(component.cameraForm.get('gatewayId')?.value).toBe('gw-1');
    expect(component.cameraForm.get('siteId')?.value).toBe('site-1');
  });

  it('should omit blank optional fields in getData()', () => {
    component.cameraForm.patchValue({
      name: '  Cámara Patio  ',
      gatewayId: '',
      zoneId: '',
      manufacturer: '   ',
      model: 'Tapo C210',
      serialNumber: '',
    });

    expect(component.isInvalid()).toBeFalse();
    const data = component.getData<Partial<DeviceDto>>();

    expect(data).toEqual({
      name: 'Cámara Patio',
      deviceTypeId: 'dt-cam',
      siteId: 'site-1',
      model: 'Tapo C210',
    });
    expect('gatewayId' in data).toBeFalse();
    expect('zoneId' in data).toBeFalse();
    expect('manufacturer' in data).toBeFalse();
    expect('serialNumber' in data).toBeFalse();
  });

  it('should mark form invalid when name is blank whitespace', () => {
    component.cameraForm.patchValue({ name: '   ' });
    expect(component.isInvalid()).toBeTrue();
  });

  it('should prefill camera fields in edit mode, disable deviceTypeId, and omit deviceTypeId from update payload', () => {
    const existingCamera = new Device({
      id: 'cam-edit-1',
      name: 'Cámara Cocina',
      siteId: 'site-1',
      zoneId: 'zone-1',
      gatewayId: 'gw-1',
      deviceTypeId: 'dt-cam',
      manufacturer: 'TP-Link',
      model: 'Tapo C210',
      serialNumber: 'SN-123',
      status: 'ONLINE',
      channels: [],
    });

    const editFixture = TestBed.createComponent(CameraForm);
    editFixture.componentRef.setInput('camera', existingCamera);
    editFixture.detectChanges();

    const editComponent = editFixture.componentInstance;
    expect(editComponent.isEditMode()).toBeTrue();
    expect(editComponent.cameraForm.get('name')?.value).toBe('Cámara Cocina');
    expect(editComponent.cameraForm.get('gatewayId')?.value).toBe('gw-1');
    expect(editComponent.cameraForm.get('zoneId')?.value).toBe('zone-1');
    expect(editComponent.cameraForm.get('deviceTypeId')?.disabled).toBeTrue();
    expect(editFixture.nativeElement.textContent).toContain('cam-edit-1');

    editComponent.cameraForm.patchValue({ name: 'Cámara Cocina Nueva', model: '' });
    const updatePayload = editComponent.getData<Partial<DeviceDto>>();
    expect(updatePayload).toEqual({
      name: 'Cámara Cocina Nueva',
      siteId: 'site-1',
      gatewayId: 'gw-1',
      zoneId: 'zone-1',
      manufacturer: 'TP-Link',
      model: '',
      serialNumber: 'SN-123',
    });
    expect('deviceTypeId' in updatePayload).toBeFalse();
  });
});
