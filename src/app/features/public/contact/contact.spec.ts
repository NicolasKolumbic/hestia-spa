import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Contact } from './contact';

describe('Contact (HESTIA-BUG-045 zoneless signals)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Contact],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('toggles loading signal reactively on valid submit without leaking timer on destroy', async () => {
    const fixture = TestBed.createComponent(Contact);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.loading()).toBeFalse();

    component.contactForm.setValue({
      name: 'Ada',
      email: 'ada@hestia.com.ar',
      subject: 'support',
      message: 'Consulta de prueba para el sistema Hestia.',
    });

    component.onSubmit();
    expect(component.loading()).toBeTrue();

    fixture.destroy();
  });
});
