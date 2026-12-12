import { CommonModule } from '@angular/common';
import { Component, inject, input, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FloatLabelInput } from '@shared/components/float-label-input/float-label-input';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { SpaceService, Zone } from 'src/app/core';
import { IconSelector } from "@shared/components/icon-selector/icon-selector";
import { zoneIcons } from '@shared/bussiness/statics/zones-icons';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DrawerBody } from '@shared/components/drawer/interfaces/drawer-body';
import { DrawerRef } from '@shared/components/drawer/interfaces/drawer-ref';


@Component({
  selector: 'hta-space-detail',
  imports: [CommonModule, FormsModule, ReactiveFormsModule, InputTextModule, SelectModule, FloatLabelInput, IconSelector],
  templateUrl: './space-detail.html',
  styleUrl: './space-detail.css',
})
export class SpaceDetail implements DrawerBody, OnInit {
  drawerRef = input.required<DrawerRef>();
  space = input<Zone | null>();
  spaceForm: FormGroup;
  #formBuilder = inject(FormBuilder);
  #spaceService = inject(SpaceService);

  icons = zoneIcons;

  constructor() {
    this.spaceForm = this.#formBuilder.group({
      name: ['', Validators.required],
      icon: ['', Validators.required],
      siteId: [null, Validators.required],
      zoneId: [null],
    });

    this.#spaceService.selectedSite$.pipe(takeUntilDestroyed()).subscribe(site => {
      if (site?.siteId && !this.space()) {
        this.spaceForm.get('siteId')?.setValue(site.siteId);
      }
    });
  }

  ngOnInit(): void {
    const currentSpace = this.space();
    if (currentSpace) {
      this.spaceForm.patchValue({
        ...currentSpace,
        zoneId: currentSpace.zoneId ?? currentSpace.id ?? null,
      });
    }

    this.drawerRef().getData(() => this.spaceForm.getRawValue());
  }

  getForm(): FormGroup {
    return this.spaceForm;
  }
  isInvalid(): boolean {
    return this.spaceForm.invalid;
  }

  getData<T>(): T {
    return this.spaceForm.getRawValue() as T;
  }

}
