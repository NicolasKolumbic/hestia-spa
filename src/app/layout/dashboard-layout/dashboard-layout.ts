import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { Navbar } from '../navbar/navbar';
import { AvatarModule } from "primeng/avatar";
import { OverlayBadgeModule } from "primeng/overlaybadge";
import { TranslateService, TranslateModule } from '@ngx-translate/core';
import { filter, startWith, map, switchMap } from 'rxjs';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Header } from "../header/header";
import { Drawer } from "@shared/components/drawer/drawer";

@Component({
  imports: [Navbar, RouterOutlet, CommonModule, TranslateModule, ToastModule, Header, Drawer],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.css',
  providers: [MessageService],
})
export class DashboardLayout implements OnInit {
  pageTitle = signal<string>('');
  #destroyRef = inject(DestroyRef);

  private routeMap: { [key: string]: string } = {
    '/app/dashboard': 'SECTIONS.DASHBOARD',
    '/app/espacios': 'SECTIONS.SPACES',
    '/app/dispositivos': 'SECTIONS.DEVICES',
    '/app/dispositivos/iluminacion': 'SECTIONS.LIGHTING',
    '/app/dispositivos/clima': 'SECTIONS.CLIMATE',
    '/app/dispositivos/seguridad': 'SECTIONS.SECURITY',
    '/app/dispositivos/energia': 'SECTIONS.ENERGY',
    '/app/automatizacion': 'SECTIONS.AUTOMATION',
    '/app/analitica': 'SECTIONS.ANALYTICS',
    '/app/configuracion': 'SECTIONS.SETTINGS'
  };

  constructor(private router: Router, private translate: TranslateService) { }

  ngOnInit() {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
      map((url: string) => this.getKey(url)),
      switchMap(key => this.translate.stream(key)),
      takeUntilDestroyed(this.#destroyRef),
    ).subscribe(title => {
      this.pageTitle.set(title);
    });
  }

  private getKey(url: string): string {
    const cleanUrl = url.split('?')[0];
    if (this.routeMap[cleanUrl]) {
      return this.routeMap[cleanUrl];
    }
    if (cleanUrl.startsWith('/app/espacios/')) {
      return 'SECTIONS.SPACES';
    }
    return 'Hestia';
  }
}
