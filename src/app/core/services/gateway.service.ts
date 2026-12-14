import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Environment } from './environment';

export interface GatewaySummary {
  id: string;
  siteId: string;
  name: string;
  status: 'ONLINE' | 'OFFLINE' | 'ERROR';
  model?: string;
}

@Injectable({
  providedIn: 'root',
})
export class GatewayService {
  #http = inject(HttpClient);
  #environment = inject(Environment);

  private readonly apiUrl = `${this.#environment.apiUrl}/gateways`;

  findAll(): Observable<GatewaySummary[]> {
    return this.#http.get<GatewaySummary[]>(this.apiUrl);
  }
}
