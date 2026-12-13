import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { Icon } from '@shared/abstractions/icon-selector/icon';
import { IconSelector } from './icon-selector';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, IconSelector],
  template: `<hta-icon-selector label="Ícono" [icons]="icons" [formControl]="ctrl" />`,
})
class IconSelectorHostComponent {
  icons: Icon[] = [{ name: 'home', label: 'Casa' }];
  ctrl = new FormControl<string>('', Validators.required);
}

describe('IconSelector (HESTIA-BUG-045 reactive validation)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IconSelectorHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('updates hasError reactively under zoneless change detection', async () => {
    const fixture = TestBed.createComponent(IconSelectorHostComponent);
    await fixture.whenStable();

    const cmp = fixture.debugElement.query(By.directive(IconSelector))
      .componentInstance as IconSelector;

    expect(cmp.hasError()).toBeFalse();

    fixture.componentInstance.ctrl.markAsTouched();
    await fixture.whenStable();
    expect(cmp.hasError()).toBeTrue();

    cmp.selectHandler({ name: 'home', label: 'Casa' });
    await fixture.whenStable();
    expect(cmp.hasError()).toBeFalse();
  });
});
