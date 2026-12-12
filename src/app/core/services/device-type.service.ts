import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { DeviceType } from '../domain/models/device-type';
import { Environment } from './environment';

type RawDeviceType = Partial<DeviceType> & { id?: string; deviceTypeId?: string };

@Injectable({
  providedIn: 'root',
})
export class DeviceTypeService {
  #http = inject(HttpClient);
  #environment = inject(Environment);

  private readonly apiUrl = `${this.#environment.apiUrl}/device-types`;

  findAll(): Observable<DeviceType[]> {
    return this.#http
      .get<RawDeviceType[]>(this.apiUrl)
      .pipe(map((items) => items.map((item) => this.#normalizeDeviceType(item))));
  }

  findById(id: string): Observable<DeviceType> {
    return this.#http
      .get<RawDeviceType>(`${this.apiUrl}/${id}`)
      .pipe(map((item) => this.#normalizeDeviceType(item)));
  }

  create(deviceType: Partial<DeviceType>): Observable<DeviceType> {
    return this.#http
      .post<RawDeviceType>(this.apiUrl, deviceType)
      .pipe(map((item) => this.#normalizeDeviceType(item)));
  }

  update(id: string, deviceType: Partial<DeviceType>): Observable<DeviceType> {
    return this.#http
      .put<RawDeviceType>(`${this.apiUrl}/${id}`, deviceType)
      .pipe(map((item) => this.#normalizeDeviceType(item)));
  }

  delete(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.apiUrl}/${id}`);
  }

  #normalizeDeviceType(raw: RawDeviceType): DeviceType {
    const resolvedId = raw.id ?? raw.deviceTypeId ?? '';
    return {
      ...raw,
      id: resolvedId,
      deviceTypeId: resolvedId,
    } as DeviceType;
  }
}
