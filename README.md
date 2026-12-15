# Hestia SPA (`hestia-spa`)

Aplicación web cliente de la plataforma **Hestia IoT**, desarrollada con **Angular 20** (arquitectura *zoneless* basada en Signals), **PrimeNG 20**, **Tailwind CSS 4**, **Leaflet** y **Socket.IO Client**.

## Arquitectura y seguridad en cliente

- **Angular 20 Zoneless + Signals:** gestión de estado reactivo mediante `signal()` y `computed()`, con limpieza automática de suscripciones (`takeUntilDestroyed()`) y destrucción de mapas Leaflet en `ngOnDestroy`.
- **Autenticación y sesión multi-pestaña:**
  - Sesiones transportadas exclusivamente por cookie HttpOnly `Authentication` (`withCredentials: true`).
  - Hidratación multi-pestaña en `authGuard` mediante `AuthService.ensureSessionHydrated()` contra `GET /api/auth/me` (recuperando perfil y organizaciones activas).
  - Flujos de inicio de sesión, registro público (`/auth/registro`), recuperación y verificación 2FA TOTP (`/2fa/authenticate`, `/2fa/generate`, `/2fa/turn-on`) con estado reactivo por signals.
  - Manejo global de expiración/revocación `HTTP 401` en `authInterceptor`, cierre resiliente en logout (`sessionReset$`, desconexión de `WebSocketService` configurado con `autoConnect: false`, y limpieza de estado en memoria vía `DeviceService.resetState()`).
- **Contexto multi-tenant:** `clientContextInterceptor` inyecta automáticamente la cabecera `x-client-id` (leída desde `AuthService.activeClientId`) únicamente hacia `environment.apiUrl`.
- **Sincronización en tiempo real (WebSocket):**
  - `DeviceService` aplica reconciliación monotónica tanto sobre eventos `channelUpdate` como al recargar el catálogo (`mergeFetchedDevicesMonotonically()`, `reconcileWatchdogs()`, `arePayloadsEqual()`), preservando el watchdog ante `HTTP 409` y evaluando `DeviceChannel.isUncertain` por precedencia temporal.
  - `WeatherService` re-suscribe automáticamente `subscribe_weather` al reconectarse el socket.

## Módulos funcionales principales

- **Autenticación y Seguridad (`/auth/*`, `/platform/settings`):** login, registro (`/auth/registro`), recuperación y configuración 2FA (`TwoFactorSetupComponent`).
- **Gestión Multi-Tenant (`/platform/clients-managment`):** alta, edición, activación/desactivación y asignación de propietarios (`ClientManagment.setOwner()`).
- **Sedes y Espacios (`/platform/clients-locations`, `/platform/spaces`):**
  - Mapa interactivo Leaflet (`RenderMap`) con popups sanitizados vía nodos DOM (`textContent`, protección anti-XSS) y coordenadas numéricas estrictas.
  - Eliminación confirmada de sedes desde `ClientLocationCard` + `ConfirmDialog` + reselección de mapa y sincronización global reactiva `SpaceService.sitesChanged$` ↔ `SiteDropdown`.
  - CRUD completo de zonas/espacios en `SpaceDetail` con normalización de PK `id` y `ConfirmDialog` único.
- **Dispositivos (`/platform/dispositivos/*`):**
  - **Iluminación (`/iluminacion`):** control SWITCH/DIMMER/RGB con debounce de 300 ms, transición pendiente confirmada por hardware ESP32-C3 y watchdog de incertidumbre.
  - **Clima (`/clima`):** controles inmutables con persistencia real debounced (300 ms) hacia `PUT /api/device-channels/:id` y widget meteorológico en tiempo real.
  - **Seguridad y Cámaras (`/seguridad`):** CRUD completo de cámaras IP (`CameraForm` alta/edición + selector de Gateway vía `GatewayService` + copia rápida de UUID para `cameras.yml`, `DeviceService.updateDevice()`/`deleteDevice()`, `ConfirmDialog`) y reproductor WebRTC/WHEP (`WhepPlayerService` + `CameraPlayer` con aislamiento `#sessionAttemptId`, timeout POST WHEP independiente de 15 s y detección de stall restringida a video).
  - **Energía (`/energia`):** supervisión de sensores y consumo.
- **Gestión de Accesos (`/platform/access-managment`):** métricas, filtros reactivos, árbol recursivo de scopes (`AccessManagmentScope`, `ScopeDropdown`) y diff deduplicado de asignaciones.

## Configuración de entornos y despliegue

La URL del backend se configura en `src/environments/environment.ts` (y su equivalente de producción) mediante `environment.apiUrl`, `environment.socketUrl` y `environment.gatewayUrl`.

El despliegue en **Vercel** utiliza `vercel.json` con rewrites SPA para servir `/index.html` en todas las rutas cliente (preservando `/assets/*` y archivos estáticos con extensión).

## Comandos de desarrollo, compilación y pruebas

```bash
# Instalar dependencias
npm install

# Servidor de desarrollo (http://localhost:4200)
npm start

# Compilación de producción (dist/)
npm run build

# Pruebas unitarias (Karma / Jasmine)
npm test
```
