import { CommonModule } from '@angular/common';
import { Component, inject, input, output, signal } from '@angular/core';
import { ConfirmationService, MenuItem } from 'primeng/api';
import { MenuModule } from 'primeng/menu';
import { TooltipModule } from 'primeng/tooltip';
import { Zone } from 'src/app/core/domain/models/zone';
import { MatIcon } from "@angular/material/icon";
import { Button } from "primeng/button";


@Component({
  selector: 'hta-space-card',
  imports: [CommonModule, MenuModule, TooltipModule, MatIcon, Button],
  templateUrl: './space-card.html',
  styleUrl: './space-card.css',
})
export class SpaceCard {
  space = input.required<Zone>();

  delete = output<Zone>();
  edit = output<Zone>();

  selectedSpace = signal<Zone | null>(null);

  menuItems: MenuItem[] = [
    {
      label: 'Editar',
      icon: 'pi pi-pencil',
      styleClass: 'px-2 py-1',
      command: () => {
        this.edit.emit(this.selectedSpace()!);
      }
    },
    {
      label: 'Eliminar',
      icon: 'pi pi-trash',
      styleClass: 'px-2 py-1 text-red-500',
      command: () => this.deleteSpace(this.selectedSpace()!)
    }
  ];

  #confirmationService = inject(ConfirmationService);

  deleteSpace(space: Zone) {
    this.#confirmationService.confirm({
      message: `¿Estás seguro de eliminar "${space.name}"?`,
      header: 'Confirmar',
      icon: 'pi pi-exclamation-triangle',
      accept: async () => {
        this.delete.emit(space);
      }
    });
  }
}
