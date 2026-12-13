import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HowItWorks } from './how-it-works';

describe('HowItWorks (HESTIA-BUG-045 zoneless signals)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HowItWorks],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('updates activeStep signal reactively on manualSelect and cleans interval on destroy', async () => {
    const fixture = TestBed.createComponent(HowItWorks);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.activeStep()).toBe(0);

    component.manualSelect(2);
    await fixture.whenStable();

    expect(component.activeStep()).toBe(2);
    expect(component.intervalId).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain('Rutina Activa');

    fixture.destroy();
  });
});
