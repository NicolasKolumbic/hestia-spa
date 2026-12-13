import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button } from './button';

@Component({
  standalone: true,
  imports: [Button],
  template: `<hta-button label="Eliminar" icon="pi-trash" severity="danger" />`,
})
class ButtonHostComponent {}

describe('Button (HESTIA-BUG-045 severity binding)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ButtonHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('binds severity input to inner PrimeNG pButton', async () => {
    const fixture = TestBed.createComponent(ButtonHostComponent);
    await fixture.whenStable();

    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(btn).toBeTruthy();
    expect(btn.className).toContain('p-button-danger');
  });
});
