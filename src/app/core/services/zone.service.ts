import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import { Zone } from '../domain/models/zone';
import { Environment } from './environment';

type RawZone = Partial<Zone> & { id?: string; zoneId?: string };

interface ZoneWritePayload {
  siteId?: string;
  name?: string;
  icon?: string;
  sortOrder?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ZoneService {
  #http = inject(HttpClient);
  #environment = inject(Environment);

  getAllZones(): Observable<Zone[]> {
    return this.#http
      .get<RawZone[]>(`${this.#environment.apiUrl}/zones`)
      .pipe(map((zones) => zones.map((zone) => this.#normalizeZone(zone))));
  }

  updateZone(zone: Zone): Observable<Zone> {
    const id = zone.id ?? zone.zoneId;
    if (!id) {
      return throwError(() => new Error('No se encontró el identificador del espacio a actualizar.'));
    }

    return this.#http
      .put<RawZone>(`${this.#environment.apiUrl}/zones/${id}`, this.#buildWritePayload(zone))
      .pipe(map((updated) => this.#normalizeZone(updated)));
  }

  deleteZone(zoneId: string): Observable<void> {
    if (!zoneId) {
      return throwError(() => new Error('No se encontró el identificador del espacio a eliminar.'));
    }

    return this.#http.delete<void>(`${this.#environment.apiUrl}/zones/${zoneId}`);
  }

  createZone(zone: Zone): Observable<Zone> {
    return this.#http
      .post<RawZone>(`${this.#environment.apiUrl}/zones`, this.#buildWritePayload(zone))
      .pipe(map((created) => this.#normalizeZone(created)));
  }

  #normalizeZone(raw: RawZone): Zone {
    const resolvedId = raw.id ?? raw.zoneId ?? '';
    return {
      ...raw,
      id: resolvedId,
      zoneId: resolvedId,
    } as Zone;
  }

  #buildWritePayload(zone: Partial<Zone>): ZoneWritePayload {
    const payload: ZoneWritePayload = {};
    if (zone.siteId) {
      payload.siteId = zone.siteId;
    }
    if (typeof zone.name === 'string') {
      payload.name = zone.name.trim();
    }
    if (typeof zone.icon === 'string' && zone.icon.trim().length > 0) {
      payload.icon = zone.icon.trim();
    }
    if (typeof zone.sortOrder === 'number' && Number.isInteger(zone.sortOrder) && zone.sortOrder >= 0) {
      payload.sortOrder = zone.sortOrder;
    }
    return payload;
  }
}
