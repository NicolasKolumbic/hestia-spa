import { Component, inject, computed, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmationService, MessageService } from 'primeng/api';

// Imports de PrimeNG
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { SelectModule } from 'primeng/select';
import { SpaceCard } from "../space-card/space-card";
import { ZoneService } from 'src/app/core/services/zone.service';
import { Zone } from "../../../../core";
import { SpaceDetail } from "../space-detail/space-detail";
import { SearchField } from "@shared/components/search-field/search-field";
import { SectionWrapper } from "@shared/components/section-wrapper/section-wrapper";
import { CardsGrid } from "@shared/components/cards-grid/cards-grid";
import { Button } from "@shared/components/button/button";
import { DrawerManagerService } from '@shared/components/drawer/services/drawer-manager.service';

@Component({
  selector: 'hta-spaces-list',
  imports: [CommonModule, FormsModule, InputTextModule,
    ButtonModule, ConfirmDialogModule, SelectModule, SpaceCard, SearchField, SectionWrapper, CardsGrid, Button],
  templateUrl: './spaces-list.html',
  providers: [ConfirmationService],
  styleUrl: './spaces-list.css',
})
export class SpacesList implements OnInit {
  #zoneService = inject(ZoneService);
  #messageService = inject(MessageService);
  #drawerManagerService = inject(DrawerManagerService);

  spaces = signal<Zone[]>([]);
  searchTerm = signal<string>('');

  filteredSpaces = computed<Zone[]>(() => {
    const term = this.searchTerm().trim().toLowerCase();
    if (!term) {
      return this.spaces();
    }
    return this.spaces().filter((space) =>
      (space.name ?? '').toLowerCase().includes(term)
    );
  });

  ngOnInit(): void {
    this.#loadZones();
  }

  newSpace(): void {
    const drawerRef = this.#drawerManagerService.open<Zone>({
      component: SpaceDetail,
      title: 'Nueva Habitación',
    });

    drawerRef.confirmed().subscribe((space: Zone) => {
      if (space) {
        this.saveSpace(space, false);
      }
    });
  }

  editHandler(zone: Zone): void {
    const drawerRef = this.#drawerManagerService.open<Zone>({
      component: SpaceDetail,
      title: 'Editar Habitación',
      inputs: {
        space: zone,
      },
    });

    drawerRef.confirmed().subscribe((updated: Zone) => {
      if (!updated) {
        return;
      }

      const resolvedId = zone.id ?? zone.zoneId ?? updated.id ?? updated.zoneId;
      this.saveSpace(
        {
          ...zone,
          ...updated,
          id: resolvedId,
          zoneId: resolvedId,
          siteId: updated.siteId ?? zone.siteId,
        },
        true
      );
    });
  }

  deleteHandler(space: Zone): void {
    const zoneId = space.id ?? space.zoneId;
    if (!zoneId) {
      this.#messageService.add({
        severity: 'error',
        summary: 'Error',
        detail: 'No se encontró el identificador del espacio a eliminar.',
      });
      return;
    }

    this.#zoneService.deleteZone(zoneId).subscribe({
      next: () => {
        this.#messageService.add({ severity: 'info', summary: 'Eliminado', detail: 'El espacio ha sido removido' });
        this.#loadZones();
      },
      error: () => {
        this.#messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el espacio.' });
      },
    });
  }

  saveSpace(zone: Zone, isEdit = false): void {
    if (!zone?.name?.trim() || !zone?.siteId) {
      this.#messageService.add({
        severity: 'warn',
        summary: 'Campos incompletos',
        detail: 'Completá el nombre y seleccioná un sitio antes de guardar el espacio.',
      });
      return;
    }

    if (isEdit) {
      this.#zoneService.updateZone(zone).subscribe({
        next: () => {
          this.#messageService.add({ severity: 'info', summary: 'Actualizado', detail: 'El espacio ha sido actualizado' });
          this.#loadZones();
        },
        error: () => {
          this.#messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar el espacio.' });
        },
      });
    } else {
      this.#zoneService.createZone(zone).subscribe({
        next: () => {
          this.#messageService.add({ severity: 'info', summary: 'Creado', detail: 'El espacio ha sido creado' });
          this.#loadZones();
        },
        error: () => {
          this.#messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo crear el espacio.' });
        },
      });
    }
  }

  searchHandler(search: string): void {
    this.searchTerm.set(search ?? '');
  }

  #loadZones(): void {
    this.#zoneService.getAllZones().subscribe({
      next: (zones) => {
        this.spaces.set(zones);
      },
      error: () => {
        this.#messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo cargar la lista de espacios.' });
        this.spaces.set([]);
      },
    });
  }

}
