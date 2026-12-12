import { Component, inject, input, OnInit, signal } from "@angular/core";
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { SiteTypeDropdownComponent } from "@core/components/site-type-dropdown/site-type-dropdown.component";
import { Site } from "@core/domain/models/site";
import { SpaceService } from "@core/index";
import { FloatLabelInput } from "@shared/components/float-label-input/float-label-input";
import { RenderMap } from "@shared/directives/render-map";
import { Button as ngButton } from 'primeng/button';
import { SectionWrapper } from "@shared/components/section-wrapper/section-wrapper";
import { Button } from "@shared/components/button/button";
import { Router } from "@angular/router";

@Component({
    selector: 'hta-client-location-form',
    templateUrl: './client-location-form.html',
    imports: [
        RenderMap,
        ReactiveFormsModule,
        FloatLabelInput,
        ngButton,
        SiteTypeDropdownComponent,
        SectionWrapper,
        Button
    ]
})
export class ClientLocationForm implements OnInit {
    id = input<string>();

    #formBuilder = inject(FormBuilder);
    #spaceService = inject(SpaceService);
    #router = inject(Router);

    site = signal<Site | null>(null);

    siteForm: FormGroup = this.#formBuilder.group({
        name: ['', Validators.required],
        type: ['', Validators.required],
        status: ['ACTIVE', Validators.required],
        addressLine: ['', Validators.required],
        city: ['', Validators.required],
        province: ['', Validators.required],
        latitude: ['', Validators.required],
        longitude: ['', Validators.required],
        postalCode: ['', Validators.required]
    });

    ngOnInit(): void {
        if (this.id()) {
            this.#spaceService.findById(this.id()!).subscribe((site) => {
                if (site) {
                    this.site.set(site);
                    this.siteForm.patchValue({
                        name: site.name,
                        type: site.type,
                        status: site.status,
                        addressLine: site.addressLine,
                        city: site.city,
                        province: site.province,
                        latitude: site.latitude,
                        longitude: site.longitude,
                        postalCode: site.postalCode
                    });
                }
            });
        }
    }

    saveSite(): void {
        if (this.siteForm.valid) {
            const rawValue = this.siteForm.getRawValue();
            const latitude = this.#parseCoordinate(rawValue.latitude, -90, 90);
            const longitude = this.#parseCoordinate(rawValue.longitude, -180, 180);

            if (latitude === null) {
                this.siteForm.get('latitude')?.setErrors({ invalidCoordinate: true });
            }
            if (longitude === null) {
                this.siteForm.get('longitude')?.setErrors({ invalidCoordinate: true });
            }
            if (latitude === null || longitude === null) {
                return;
            }

            const siteDto = {
                ...rawValue,
                latitude,
                longitude,
            };

            if (this.id()) {
                this.#spaceService.update({
                    id: this.id()!,
                    countryCode: 'AR',
                    timezone: 'America/Argentina/Cordoba',
                    locale: 'es-AR',
                    ...siteDto
                }).subscribe((updatedSite) => {
                    this.site.set(updatedSite ?? siteDto);
                    this.cancel();
                });
            } else {
                this.#spaceService.create({
                    countryCode: 'AR',
                    timezone: 'America/Argentina/Cordoba',
                    locale: 'es-AR',
                    ...siteDto
                }).subscribe((newSite) => {
                    this.site.set(newSite);
                    this.cancel();
                });
            }
        }
    }

    #parseCoordinate(value: unknown, min: number, max: number): number | null {
        if (value === null || value === undefined || (typeof value === 'string' && value.trim() === '')) {
            return null;
        }
        const parsed = typeof value === 'number' ? value : Number(String(value).trim());
        if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
            return null;
        }
        return parsed;
    }

    onLocationChange({ lat, lng }: { lat: number; lng: number }): void {
        this.siteForm.patchValue({
            latitude: lat,
            longitude: lng,
        });
        this.siteForm.get('latitude')?.markAsDirty();
        this.siteForm.get('longitude')?.markAsDirty();
    }

    cancel(): void {
        this.#router.navigate(['/platform/client-locations-list']);
    }
}