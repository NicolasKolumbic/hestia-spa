import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AvatarModule } from 'primeng/avatar';
import { OverlayBadgeModule } from 'primeng/overlaybadge';
import { SiteDropdown } from '@shared/bussiness/site-dropdown/site-dropdown';
import { AuthService } from '@core/services/auth.service';
import { User } from '@core/domain/models/user';
import { Menu } from 'primeng/menu';
import { MenuItem } from 'primeng/api';
import { Router } from '@angular/router';

@Component({
  selector: 'hta-header',
  imports: [AvatarModule, OverlayBadgeModule, SiteDropdown, Menu],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  #auth = inject(AuthService);
  #router = inject(Router);

  user = signal<User | null>(null);
  items: MenuItem[] = [
    {
      label: 'Cerrar Sessión',
      icon: 'pi pi-sign-out',
      command: () => this.logout(),
    },
  ];

  constructor() {
    this.user.set(this.#auth.user ?? null);
    this.#auth.user$.pipe(takeUntilDestroyed()).subscribe((nextUser) => {
      this.user.set(nextUser);
    });
  }

  logout(): void {
    this.#auth
      .logout()
      .pipe(finalize(() => void this.#router.navigate(['/auth/login'])))
      .subscribe({
        error: () => {
          // Session cleanup and navigation are guaranteed in finalize()
        },
      });
  }
}
