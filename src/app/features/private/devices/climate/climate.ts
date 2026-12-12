import { Component, computed, DestroyRef, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule, NgModel } from '@angular/forms';
import { KnobModule } from 'primeng/knob';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { filter, switchMap } from 'rxjs';
import { DeviceService } from '@core/services/device.service';
import { WeatherService } from '@core/services/weather.service';
import { SiteCard, SpaceService } from '@core/index';
import { CLIMATE_CHANNEL_TYPES } from '@core/domain/models/device-channel-type';
import { DeviceChannelPayload } from '@core/domain/dtos/device-channel.dto';
import { WeatherTimeStamp } from '../../../../core/domain/models/weather-timestamp';

export type ClimateMode = 'cool' | 'heat' | 'fan';

export interface ClimateZoneView {
  readonly id: string;
  readonly name: string;
  readonly isOn: boolean;
  readonly isPending: boolean;
  readonly mode: ClimateMode;
  readonly currentTemp: number;
  readonly targetTemp: number;
  readonly humidity: number;
  readonly payload: Readonly<DeviceChannelPayload>;
}

@Component({
  selector: 'app-climate',
  standalone: true,
  imports: [CommonModule, FormsModule, KnobModule, ToggleSwitchModule],
  templateUrl: './climate.html',
  styleUrl: './climate.css',
})
export class Climate implements OnInit, OnDestroy {
  #deviceService = inject(DeviceService);
  #weatherService = inject(WeatherService);
  #spaceService = inject(SpaceService);
  #destroyRef = inject(DestroyRef);

  readonly #debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
  readonly targetTempDebounceMs = 300;
  readonly minTargetTemp = 16;
  readonly maxTargetTemp = 30;

  weather = signal<WeatherTimeStamp | null>(null);
  draftTargetTemps = signal<Record<string, number>>({});

  zones = computed<ClimateZoneView[]>(() =>
    this.#deviceService.climateDevices().flatMap(device =>
      device.channels
        .filter(ch => (CLIMATE_CHANNEL_TYPES as string[]).includes(ch.type))
        .map(ch => ({
          id: ch.channelId,
          name: device.name,
          isOn: ch.isOn,
          isPending: ch.isPending,
          mode: this.#normalizeMode(ch.payload['mode']),
          currentTemp: (ch.payload['currentTemp'] as number) ?? 0,
          targetTemp: (ch.payload['targetTemp'] as number) ?? 22,
          humidity: (ch.payload['humidity'] as number) ?? 0,
          payload: { ...ch.payload },
        }))
    )
  );

  ngOnInit() {
    this.#deviceService
      .getAllDevices()
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        error: (err) => console.error('Error al cargar dispositivos de climatización:', err),
      });

    this.#spaceService.selectedSite$
      .pipe(
        filter((site): site is SiteCard => !!site && site.latitude !== undefined && site.longitude !== undefined),
        switchMap(site => this.#weatherService.watchWeather(site.latitude, site.longitude)),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe({
        next: (weather: WeatherTimeStamp) => {
          this.weather.set(weather);
        },
        error: (err) => console.error('Error al suscribirse al clima:', err),
      });
  }

  ngOnDestroy(): void {
    for (const timer of this.#debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.#debounceTimers.clear();
  }

  getEffectiveTargetTemp(zone: ClimateZoneView): number {
    const draft = this.draftTargetTemps()[zone.id];
    return draft !== undefined ? draft : zone.targetTemp;
  }

  toggleZone(zone: ClimateZoneView, nextIsOn: boolean, switchModel?: NgModel): void {
    if (zone.isPending) {
      switchModel?.control.setValue(zone.isOn, { emitEvent: false });
      return;
    }

    this.#deviceService
      .updateChannelState(zone.id, { isOn: nextIsOn })
      .subscribe({
        error: (err) => {
          console.error(`Error al conmutar zona climática ${zone.id}:`, err);
          switchModel?.control.setValue(zone.isOn, { emitEvent: false });
        },
      });
  }

  setMode(zone: ClimateZoneView, mode: ClimateMode): void {
    if (!zone.isOn || zone.isPending || zone.mode === mode) {
      return;
    }

    this.#deviceService
      .updateChannelState(zone.id, {
        payload: { ...zone.payload, mode },
      })
      .subscribe({
        error: (err) => console.error(`Error al actualizar modo en canal ${zone.id}:`, err),
      });
  }

  onTargetTempChange(zone: ClimateZoneView, rawTemp: number): void {
    if (!zone.isOn || zone.isPending || !Number.isFinite(rawTemp)) {
      return;
    }

    const clamped = Math.min(this.maxTargetTemp, Math.max(this.minTargetTemp, Math.round(rawTemp)));
    this.draftTargetTemps.update((drafts) => ({
      ...drafts,
      [zone.id]: clamped,
    }));

    const existingTimer = this.#debounceTimers.get(zone.id);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      this.#debounceTimers.delete(zone.id);
      const latestZone = this.zones().find((z) => z.id === zone.id) ?? zone;
      if (!latestZone.isOn || latestZone.isPending) {
        this.#clearDraftTemp(zone.id);
        return;
      }

      this.#deviceService
        .updateChannelState(zone.id, {
          payload: { ...latestZone.payload, targetTemp: clamped },
        })
        .subscribe({
          next: () => this.#clearDraftTemp(zone.id),
          error: (err) => {
            console.error(`Error al actualizar temperatura objetivo en canal ${zone.id}:`, err);
            this.#clearDraftTemp(zone.id);
          },
        });
    }, this.targetTempDebounceMs);

    this.#debounceTimers.set(zone.id, timer);
  }

  getKnobColor(zone: { mode: string; isOn: boolean }): string {
    if (!zone.isOn) return '#64748b';
    switch (zone.mode) {
      case 'heat': return '#F06428';
      case 'cool': return '#3B82F6';
      case 'fan': return '#22c55e';
      default: return '#F06428';
    }
  }

  #clearDraftTemp(channelId: string): void {
    this.draftTargetTemps.update((drafts) => {
      if (!(channelId in drafts)) {
        return drafts;
      }
      const next = { ...drafts };
      delete next[channelId];
      return next;
    });
  }

  #normalizeMode(mode: unknown): ClimateMode {
    if (mode === 'heat' || mode === 'cool' || mode === 'fan') {
      return mode;
    }
    return 'cool';
  }
}
