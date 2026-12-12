import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { Climate } from './climate';
import { DeviceService } from '@core/services/device.service';
import { WeatherService } from '@core/services/weather.service';
import { SpaceService } from '@core/index';
import { Device } from '@core/domain/models/device';
import { DeviceDto } from '@core/domain/dtos/device.dto';
import { DeviceChannelDto } from '@core/domain/dtos/device-channel.dto';

describe('Climate', () => {
  let component: Climate;
  let fixture: ComponentFixture<Climate>;
  let climateDevicesSignal = signal<Device[]>([]);
  let deviceServiceSpy: jasmine.SpyObj<DeviceService> & { climateDevices: typeof climateDevicesSignal };

  const sampleDevice = new Device({
    id: 'dev-1',
    name: 'Aire Living',
    manufacturer: 'Hestia',
    model: 'AC-1',
    channels: [
      {
        id: 'ch-climate-1',
        deviceId: 'dev-1',
        channelIndex: 0,
        name: 'Termostato',
        type: 'THERMOSTAT',
        isOn: true,
        payload: {
          mode: 'cool',
          currentTemp: 24,
          targetTemp: 22,
          humidity: 50,
        },
      } as unknown as DeviceChannelDto,
    ],
  } as unknown as DeviceDto);

  beforeEach(async () => {
    climateDevicesSignal = signal<Device[]>([sampleDevice]);
    const spy = jasmine.createSpyObj<DeviceService>('DeviceService', [
      'getAllDevices',
      'updateChannelState',
    ]);
    spy.getAllDevices.and.returnValue(of([sampleDevice]));
    spy.updateChannelState.and.returnValue(of({} as DeviceChannelDto));

    deviceServiceSpy = Object.assign(spy, {
      climateDevices: climateDevicesSignal,
    });

    await TestBed.configureTestingModule({
      imports: [Climate],
      providers: [
        { provide: DeviceService, useValue: deviceServiceSpy },
        { provide: WeatherService, useValue: { watchWeather: () => of() } },
        { provide: SpaceService, useValue: { selectedSite$: of(null) } },
      ],
    })
      .overrideComponent(Climate, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(Climate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('dispatches DeviceService.updateChannelState on toggleZone without mutating computed zone', () => {
    const zone = component.zones()[0];
    component.toggleZone(zone, false);

    expect(deviceServiceSpy.updateChannelState).toHaveBeenCalledWith('ch-climate-1', {
      isOn: false,
    });
    expect(zone.isOn).toBeTrue();
  });

  it('dispatches DeviceService.updateChannelState on setMode preserving existing payload', () => {
    const zone = component.zones()[0];
    component.setMode(zone, 'heat');

    expect(deviceServiceSpy.updateChannelState).toHaveBeenCalledWith('ch-climate-1', {
      payload: jasmine.objectContaining({
        mode: 'heat',
        targetTemp: 22,
        currentTemp: 24,
      }),
    });
    expect(zone.mode).toBe('cool');
  });

  it('debounces targetTemp changes and clamps within [16, 30]', fakeAsync(() => {
    const zone = component.zones()[0];

    component.onTargetTempChange(zone, 25);
    component.onTargetTempChange(zone, 35);
    expect(component.getEffectiveTargetTemp(zone)).toBe(30);
    expect(deviceServiceSpy.updateChannelState).not.toHaveBeenCalled();

    tick(300);

    expect(deviceServiceSpy.updateChannelState).toHaveBeenCalledTimes(1);
    expect(deviceServiceSpy.updateChannelState).toHaveBeenCalledWith('ch-climate-1', {
      payload: jasmine.objectContaining({
        mode: 'cool',
        targetTemp: 30,
      }),
    });
    expect(component.getEffectiveTargetTemp(zone)).toBe(22);
  }));
});
