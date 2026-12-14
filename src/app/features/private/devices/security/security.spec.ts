import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, of } from 'rxjs';
import { ConfirmationService } from 'primeng/api';
import { Security } from './security';
import { DeviceService } from '@core/services/device.service';
import { Device } from '@core/domain/models/device';
import { CameraStreamService } from '@core/services/camera-stream.service';
import { CameraPlayer } from './components/camera-player/camera-player';
import { DeviceTypeService } from '@core/services/device-type.service';
import { GatewayService } from '@core/services/gateway.service';
import { SpaceService, ZoneService } from '@core/index';

describe('Security', () => {
  let component: Security;
  let fixture: ComponentFixture<Security>;

  let mockDevicesSignal: any;
  let mockCameraDevicesSignal: any;
  let mockDeviceService: any;
  let mockCameraStreamService: any;

  const mockCameraDevice1 = new Device({
    id: 'cam-device-1',
    name: 'Cámara Cocina Comedor',
    status: 'ONLINE',
    manufacturer: 'TP-Link',
    model: 'Tapo C210',
    serialNumber: 'SN-12345',
    channels: [
      {
        channelId: 'ch-cam-1',
        deviceId: 'cam-device-1',
        channelIndex: 0,
        name: 'Stream Principal',
        type: 'CAMERA',
        isPrimary: true,
        isOn: true,
        brightness: 0,
        color: '#ffffff',
        payload: {},
      },
    ],
  });

  const mockCameraDevice2 = new Device({
    id: 'cam-device-2',
    name: 'Cámara Entrada',
    status: 'OFFLINE',
    manufacturer: 'TP-Link',
    model: 'Tapo C200',
    serialNumber: 'SN-67890',
    channels: [
      {
        channelId: 'ch-cam-2',
        deviceId: 'cam-device-2',
        channelIndex: 0,
        name: 'Stream Entrada',
        type: 'CAMERA',
        isPrimary: true,
        isOn: false,
        brightness: 0,
        color: '#ffffff',
        payload: {},
      },
    ],
  });

  const mockLightDevice = new Device({
    id: 'light-device-1',
    name: 'Luz Cocina',
    status: 'ONLINE',
    channels: [
      {
        channelId: 'ch-light-1',
        deviceId: 'light-device-1',
        channelIndex: 0,
        name: 'Luz',
        type: 'SWITCH',
        isPrimary: true,
        isOn: true,
        brightness: 100,
        color: '#ffffff',
        payload: {},
      },
    ],
  });

  const mockLockDevice = new Device({
    id: 'lock-device-1',
    name: 'Cerradura Entrada',
    status: 'ONLINE',
    channels: [
      {
        channelId: 'ch-lock-1',
        deviceId: 'lock-device-1',
        channelIndex: 0,
        name: 'Cerradura',
        type: 'LOCK',
        isPrimary: true,
        isOn: true,
        brightness: 0,
        color: '#ffffff',
        payload: {},
      },
    ],
  });

  beforeEach(async () => {
    mockDevicesSignal = signal<Device[]>([mockCameraDevice1, mockCameraDevice2, mockLightDevice, mockLockDevice]);
    mockCameraDevicesSignal = signal<Device[]>([mockCameraDevice1, mockCameraDevice2]);

    mockDeviceService = {
      devices: mockDevicesSignal,
      cameraDevices: mockCameraDevicesSignal,
      getAllDevices: jasmine.createSpy('getAllDevices').and.returnValue(of([])),
      createDevice: jasmine.createSpy('createDevice').and.returnValue(of(mockCameraDevice1)),
      updateDevice: jasmine.createSpy('updateDevice').and.returnValue(of(mockCameraDevice1)),
      deleteDevice: jasmine.createSpy('deleteDevice').and.returnValue(of(void 0)),
    };

    mockCameraStreamService = {
      resolveCameraStream: jasmine.createSpy('resolveCameraStream').and.returnValue(of(null)),
    };

    const siteSubject = new BehaviorSubject<any>({ siteId: 'site-1', name: 'Casa Rosario' });

    await TestBed.configureTestingModule({
      imports: [Security],
      providers: [
        provideZonelessChangeDetection(),
        { provide: DeviceService, useValue: mockDeviceService },
        { provide: CameraStreamService, useValue: mockCameraStreamService },
        { provide: SpaceService, useValue: { selectedSite$: siteSubject.asObservable() } },
        { provide: DeviceTypeService, useValue: { findAll: jasmine.createSpy('findAll').and.returnValue(of([])) } },
        { provide: GatewayService, useValue: { findAll: jasmine.createSpy('findAll').and.returnValue(of([])) } },
        { provide: ZoneService, useValue: { getAllZones: jasmine.createSpy('getAllZones').and.returnValue(of([])) } },
      ],
    })
    .compileComponents();

    fixture = TestBed.createComponent(Security);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and call getAllDevices on init', () => {
    expect(component).toBeTruthy();
    expect(mockDeviceService.getAllDevices).toHaveBeenCalled();
  });

  it('should render only camera devices and filter out non-camera devices', () => {
    const cameraCards = fixture.debugElement.queryAll(By.css('hta-camera-player'));
    expect(cameraCards.length).toBe(2);

    const names = fixture.nativeElement.textContent;
    expect(names).toContain('Cámara Cocina Comedor');
    expect(names).toContain('Cámara Entrada');
    expect(names).not.toContain('Luz Cocina');
    expect(names).not.toContain('Cerradura Entrada');
  });

  it('should pass correct deviceId and cameraName to each CameraPlayer instance', () => {
    const players = fixture.debugElement.queryAll(By.directive(CameraPlayer));
    expect(players.length).toBe(2);

    const player1 = players[0].componentInstance as CameraPlayer;
    expect(player1.deviceId()).toBe('cam-device-1');
    expect(player1.cameraName()).toBe('Cámara Cocina Comedor');
    expect(player1.autoPlay()).toBeFalse();

    const player2 = players[1].componentInstance as CameraPlayer;
    expect(player2.deviceId()).toBe('cam-device-2');
    expect(player2.cameraName()).toBe('Cámara Entrada');
    expect(player2.autoPlay()).toBeFalse();
  });

  it('should not initiate any WebRTC connections automatically upon entering Security', () => {
    expect(mockCameraStreamService.resolveCameraStream).not.toHaveBeenCalled();
  });

  it('should display camera count badge in header', () => {
    expect(component.totalCameras()).toBe(2);
    expect(fixture.nativeElement.textContent).toContain('2 cámaras disponibles');
  });

  it('should display empty state when no camera devices are available', () => {
    mockCameraDevicesSignal.set([]);
    fixture.detectChanges();

    const players = fixture.debugElement.queryAll(By.directive(CameraPlayer));
    expect(players.length).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('No hay cámaras registradas');
    expect(fixture.nativeElement.textContent).toContain('Agregar cámara');
  });

  it('should render Agregar cámara button in header and open dialog on click', () => {
    const addButton = fixture.debugElement.query(By.css('hta-button'));
    expect(addButton).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Agregar cámara');

    component.openAddCameraDialog();
    fixture.detectChanges();

    expect(component.showDialog()).toBeTrue();
    expect(fixture.debugElement.query(By.css('hta-camera-form'))).toBeTruthy();
  });

  it('should create camera device and refresh list on confirmHandler', () => {
    const payload = {
      name: 'Cámara Jardín',
      deviceTypeId: 'dt-cam-1',
      siteId: 'site-1',
      gatewayId: 'gw-1',
    };

    component.openAddCameraDialog();
    component.confirmHandler(payload);

    expect(mockDeviceService.createDevice).toHaveBeenCalledWith(payload);
    expect(mockDeviceService.getAllDevices).toHaveBeenCalledTimes(2);
    expect(component.showDialog()).toBeFalse();
    expect(component.isSaving()).toBeFalse();
  });

  it('should open edit dialog for selected camera and call updateDevice on confirmHandler', () => {
    const updatePayload = {
      name: 'Cámara Cocina Editada',
      manufacturer: 'TP-Link',
      model: 'Tapo C220',
    };

    component.openEditCameraDialog(mockCameraDevice1);
    fixture.detectChanges();

    expect(component.showDialog()).toBeTrue();
    expect(component.selectedCamera()).toBe(mockCameraDevice1);
    expect(component.dialogTitle()).toBe('Editar cámara');

    component.confirmHandler(updatePayload);

    expect(mockDeviceService.updateDevice).toHaveBeenCalledWith('cam-device-1', updatePayload);
    expect(mockDeviceService.createDevice).not.toHaveBeenCalled();
    expect(mockDeviceService.getAllDevices).toHaveBeenCalledTimes(2);
    expect(component.showDialog()).toBeFalse();
    expect(component.selectedCamera()).toBeNull();
  });

  it('should ask confirmation and call deleteDevice when accepted', () => {
    const confirmationService = fixture.debugElement.injector.get(ConfirmationService);
    const confirmSpy = spyOn(confirmationService, 'confirm').and.callFake((config: any) => {
      config.accept?.();
      return confirmationService;
    });

    component.confirmDeleteCamera(mockCameraDevice1);

    expect(confirmSpy).toHaveBeenCalled();
    expect(mockDeviceService.deleteDevice).toHaveBeenCalledWith('cam-device-1');
    expect(component.isDeletingId()).toBeNull();
  });
});
