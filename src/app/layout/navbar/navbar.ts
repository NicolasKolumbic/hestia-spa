import { CommonModule } from '@angular/common';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { MenuModule } from 'primeng/menu';
import { ButtonModule } from 'primeng/button';
import { AvatarModule } from 'primeng/avatar';
import { BadgeModule } from 'primeng/badge';
import { RippleModule } from 'primeng/ripple';
import { TranslateService } from '@ngx-translate/core';
import { HestiaBrand } from '@shared/components/hestia-brand/hestia-brand';
import { AccessManagmentService } from '@features/private/access-managment/services/access-managment.service';
import { catchError, of, switchMap } from 'rxjs';

type Menues = (MenuItem & { routerLinkActiveOptions?: { exact: boolean } })[];

@Component({
  selector: 'hta-navbar',
  imports: [CommonModule, ButtonModule, AvatarModule, MenuModule, BadgeModule, RippleModule, HestiaBrand, RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css',
})
export class Navbar implements OnInit {
  items = signal<Menues>([]);
  #destroyRef = inject(DestroyRef);

  constructor(
    private translate: TranslateService,
    private accessManagmentService: AccessManagmentService,
  ) {
    this.accessManagmentService
      .hasHigherAccess()
      .pipe(
        catchError(() => of({ hasAccess: false })),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe(({ hasAccess }) => {
        this.buildMenu(hasAccess);
      });
  }

  ngOnInit() {
    this.translate.onLangChange
      .pipe(
        switchMap(() =>
          this.accessManagmentService
            .hasHigherAccess()
            .pipe(catchError(() => of({ hasAccess: false }))),
        ),
        takeUntilDestroyed(this.#destroyRef),
      )
      .subscribe(({ hasAccess }) => {
        this.buildMenu(hasAccess);
      });
  }

  buildMenu(hasAccess: boolean = false) {
    const menus = [
      {
        label: this.translate.instant('MENU.MAIN'),
        items: [
          {
            label: this.translate.instant('MENU.DASHBOARD'),
            icon: 'pi pi-home',
            routerLink: '/platform/dashboard'
          },
          {
            label: this.translate.instant('MENU.MY_SPACES'),
            icon: 'pi pi-th-large',
            routerLink: '/platform/espacios'
          }
        ]
      },
      {
        separator: true
      },
      {
        label: this.translate.instant('MENU.DEVICES'),
        items: [
          {
            label: this.translate.instant('MENU.SUMMARY'),
            icon: 'pi pi-list',
            routerLink: '/platform/dispositivos',
            routerLinkActiveOptions: { exact: true }
          },
          {
            label: this.translate.instant('MENU.LIGHTING'),
            icon: 'pi pi-lightbulb',
            routerLink: '/platform/dispositivos/iluminacion'
          },
          {
            label: this.translate.instant('MENU.CLIMATE_CONTROL'),
            icon: 'pi pi-cloud',
            routerLink: '/platform/dispositivos/clima'
          },
          {
            label: this.translate.instant('MENU.SECURITY'),
            icon: 'pi pi-shield',
            routerLink: '/platform/dispositivos/seguridad'
          },
          {
            label: this.translate.instant('MENU.ENERGY'),
            icon: 'pi pi-bolt',
            routerLink: '/platform/dispositivos/energia'
          }
        ]
      },
      {
        separator: true
      },
      {
        label: this.translate.instant('MENU.MANAGEMENT'),
        items: [
          {
            label: this.translate.instant('MENU.AUTOMATION'),
            icon: 'pi pi-cog',
            routerLink: '/platform/automatizacion'
          },
          {
            label: this.translate.instant('MENU.ANALYTICS'),
            icon: 'pi pi-chart-bar',
            routerLink: '/platform/analitica'
          }
        ]
      },
      {
        separator: true
      },
      {
        label: this.translate.instant('MENU.ACCOUNT'),
        items: [
          {
            label: this.translate.instant('MENU.SETTINGS'),
            icon: 'pi pi-sliders-h',
            routerLink: '/platform/configuracion'
          }
        ]
      },
      {
        separator: true,
        hasAccess: hasAccess
      },
      {
        label: this.translate.instant('SECTIONS.ADMIN'),
        items: [
          {
            label: this.translate.instant('MENU.ACCESS_MANAGEMENT'),
            icon: 'icon-accessuser',
            routerLink: '/platform/access-managment'
          },
          {
            label: this.translate.instant('MENU.CLIENTS_MANAGEMENT'),
            icon: 'pi pi-building',
            routerLink: '/platform/clients-managment'
          },
          {
            label: this.translate.instant('MENU.CLIENTS_LOCATIONS'),
            icon: 'icon-marker-and-circle',
            routerLink: '/platform/client-locations-list'
          }
        ],
        hasAccess: hasAccess
      },
    ];

    this.items.set(menus.filter(m => m.hasAccess !== false));

  }
}
