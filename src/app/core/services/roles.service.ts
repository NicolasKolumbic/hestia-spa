import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Environment } from './environment';
import { catchError, Observable, shareReplay, throwError } from 'rxjs';
import { RoleDto } from '@core/domain/dtos/role.dto';

@Injectable({
  providedIn: 'root',
})
export class RolesService {
  #http = inject(HttpClient);
  #environment = inject(Environment);
  #rolesCache$: Observable<RoleDto[]> | null = null;

  getAllRoles(forceRefresh = false): Observable<RoleDto[]> {
    if (forceRefresh || !this.#rolesCache$) {
      const request$ = this.#http
        .get<RoleDto[]>(`${this.#environment.apiUrl}/roles`, { withCredentials: true })
        .pipe(
          catchError((err) => {
            if (this.#rolesCache$ === request$) {
              this.#rolesCache$ = null;
            }
            return throwError(() => err);
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
      this.#rolesCache$ = request$;
    }

    return this.#rolesCache$;
  }

  invalidateCache(): void {
    this.#rolesCache$ = null;
  }
}
