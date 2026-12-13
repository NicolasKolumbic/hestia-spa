import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { DropdownOption } from '@shared/abstractions/dropdown/dropdown-option';
import { MultiSelect } from './multi-select';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, MultiSelect],
  template: `
    <hta-multi-select
      id="ms-test"
      placeholder="Elegir"
      [options]="options"
      [formControl]="ctrl"
    />
  `,
})
class MultiSelectHostComponent {
  options: DropdownOption[] = [{ label: 'Uno', value: '1' }];
  ctrl = new FormControl<string[] | null>(null, Validators.required);
}

describe('MultiSelect (HESTIA-BUG-045 reactive validation)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MultiSelectHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('updates hasError reactively when control becomes touched/invalid and valid', async () => {
    const fixture = TestBed.createComponent(MultiSelectHostComponent);
    await fixture.whenStable();

    const cmp = fixture.debugElement.query(By.directive(MultiSelect))
      .componentInstance as MultiSelect;

    expect(cmp.hasError()).toBeFalse();

    fixture.componentInstance.ctrl.markAsTouched();
    await fixture.whenStable();
    expect(cmp.hasError()).toBeTrue();

    fixture.componentInstance.ctrl.setValue(['1']);
    await fixture.whenStable();
    expect(cmp.hasError()).toBeFalse();
  });
});
