import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { HostControl } from '@shared/directives/host-control';
import { ButtonModule } from 'primeng/button';
import { Icon } from '@shared/abstractions/icon-selector/icon';
import { MatIconModule } from '@angular/material/icon';
import { NgClass } from '@angular/common';
import { map, startWith, switchMap } from 'rxjs';

@Component({
  selector: 'hta-icon-selector',
  imports: [ButtonModule, MatIconModule, NgClass],
  templateUrl: './icon-selector.html',
  styleUrl: './icon-selector.css',
  hostDirectives: [
    HostControl
  ]
})
export class IconSelector {
  icons = input.required<Icon[]>();
  label = input.required();
  control = inject(HostControl);

  selected = computed<string>(() => this.control.value());

  hasError = toSignal(
    toObservable(this.control.control).pipe(
      switchMap((ctrl) =>
        ctrl.events.pipe(
          startWith(null),
          map(() => ctrl.invalid && (ctrl.touched || ctrl.dirty)),
        ),
      ),
    ),
    { initialValue: false },
  );

  selectHandler(icon: Icon) {
    this.control.setValue(icon.name);
    this.control.control().markAsDirty();
    this.control.control().markAsTouched();
  }
}
