import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { finalize } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { SectionWrapper } from "@shared/components/section-wrapper/section-wrapper";
import { ClientLocationCard } from "./components/client-location-card/client-location-card";
import { SiteCard, SpaceService } from '@core/index';
import { RenderMap } from '@shared/directives/render-map';
import { Button } from '@shared/components/button/button';
import { CardModule } from 'primeng/card';
import { Button as ngButton } from 'primeng/button';

@Component({
  selector: 'hta-client-locations',
  imports: [Button, SectionWrapper, RenderMap, CardModule, ngButton, ClientLocationCard, ConfirmDialogModule],
  providers: [ConfirmationService],
  templateUrl: './client-locations.html',
  styleUrl: './client-locations.css',
})
export class ClientLocations implements OnInit {
  #spaceService = inject(SpaceService);
  #router = inject(Router);
  #destroyRef = inject(DestroyRef);
  #confirmationService = inject(ConfirmationService);
  #messageService = inject(MessageService, { optional: true });

  sites = signal<SiteCard[]>([]);
  selectedSite = signal<SiteCard | null>(null);
  showMobileMap = signal<boolean>(false);
  deletingSiteId = signal<string | null>(null);

  ngOnInit(): void {
    this.loadSites();
  }

  newSite(id?: string): void {
    const route = id ? ['/platform/clients-locations', id] : ['/platform/clients-locations'];
    this.#router.navigate(route);
  }

  selectSite(site: SiteCard): void {
    this.selectedSite.set(site);
  }

  toggleMobileMap(): void {
    this.showMobileMap.update((visible) => !visible);
  }

  confirmDeleteSite(site: SiteCard): void {
    if (this.deletingSiteId()) {
      return;
    }

    this.#confirmationService.confirm({
      header: 'Eliminar sitio',
      message: `¿Estás seguro de eliminar "${site.name}"? Esta acción es irreversible y eliminará también sus espacios, dispositivos, gateways y sesiones de video activas.`,
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.deleteSite(site);
      },
    });
  }

  deleteSite(site: SiteCard): void {
    if (this.deletingSiteId()) {
      return;
    }

    this.deletingSiteId.set(site.siteId);
    this.#spaceService
      .delete(site.siteId)
      .pipe(
        takeUntilDestroyed(this.#destroyRef),
        finalize(() => this.deletingSiteId.set(null)),
      )
      .subscribe({
        next: () => {
          this.#messageService?.add({
            severity: 'success',
            summary: 'Sitio eliminado',
            detail: `El sitio "${site.name}" se eliminó correctamente.`,
          });
          this.loadSites();
        },
        error: (err: HttpErrorResponse) => {
          const rawMessage = err?.error?.message;
          const detail = Array.isArray(rawMessage)
            ? rawMessage.join(', ')
            : typeof rawMessage === 'string' && rawMessage.trim().length > 0
              ? rawMessage
              : `No se pudo eliminar el sitio "${site.name}".`;

          this.#messageService?.add({
            severity: 'error',
            summary: 'Error al eliminar sitio',
            detail,
          });
        },
      });
  }

  loadSites(): void {
    this.#spaceService
      .getAll()
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe((response) => {
        this.sites.set(response.items);
        const currentSelected = this.selectedSite();
        const stillExists = currentSelected
          ? response.items.find((item) => item.siteId === currentSelected.siteId)
          : null;
        this.selectedSite.set(stillExists ?? response.items[0] ?? null);
      });
  }
}
