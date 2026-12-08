import { ApplicationConfig, importProvidersFrom, inject, provideAppInitializer, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { providePrimeNG } from 'primeng/config';
import { provideAnimations } from '@angular/platform-browser/animations';
import { HttpClient, provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { TranslateLoader, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SocketIoConfig, SocketIoModule } from 'ngx-socket-io';
import { routes } from './app.routes';
import { HestiaPreset } from '@shared/styles/hestia-preset';
import { provideTranslateService } from "@ngx-translate/core";
import { authInterceptor } from '@core/services/auth-interceptor';
import { clientContextInterceptor } from '@core/services/client-context.interceptor';

import { environment } from 'src/environments/environment';

export class CustomTranslateLoader implements TranslateLoader {
  constructor(private http: HttpClient) { }

  getTranslation(lang: string): Observable<any> {
    return this.http.get(`/assets/i18n/${lang}.json`).pipe(
      catchError((error) => {
        console.error('Error loading translations:', error);
        throw error;
      })
    );
  }
}

export function HttpLoaderFactory(http: HttpClient) {
  return new CustomTranslateLoader(http);
}

export function getSocketUrl(): string {
  if (environment.socketUrl) {
    return environment.socketUrl;
  }
  if (environment.apiUrl) {
    try {
      const url = new URL(environment.apiUrl);
      return url.origin;
    } catch {
      // fallback to default
    }
  }
  return environment.production ? 'https://hestia-web-api.onrender.com' : 'http://localhost:3000';
}

export const socketConfig: SocketIoConfig = {
  url: getSocketUrl(),
  options: {
    transports: ['websocket'],
    autoConnect: false,
    withCredentials: true
  }
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideAnimations(),
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, clientContextInterceptor])),
    provideRouter(routes, withComponentInputBinding()),
    provideTranslateService({
      defaultLanguage: 'es',
      loader: {
        provide: TranslateLoader,
        useFactory: HttpLoaderFactory,
        deps: [HttpClient]
      }
    }),
    provideAppInitializer(() => {
      const translate = inject(TranslateService);
      translate.setFallbackLang('es');
      return firstValueFrom(translate.use('es'));
    }),
    importProvidersFrom(SocketIoModule.forRoot(socketConfig)),
    providePrimeNG({
      theme: {
        preset: HestiaPreset,
        options: {
          darkModeSelector: 'system',
          cssLayer: {
            name: 'primeng',
            order: 'tailwind-base, primeng, tailwind-utilities'
          }
        }
      }
    })
  ]
};

