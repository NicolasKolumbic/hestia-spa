import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Dialog } from './dialog';

describe('Dialog (HESTIA-BUG-045 null-safe handlers)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dialog],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('does not throw TypeError on confirmHandler or cancelHandler when no #content is projected', () => {
    const fixture = TestBed.createComponent(Dialog);
    const component = fixture.componentInstance;
    component.show.set(true);

    let confirmed = false;
    let cancelled = false;
    component.confirm.subscribe(() => (confirmed = true));
    component.cancel.subscribe(() => (cancelled = true));

    expect(() => component.confirmHandler()).not.toThrow();
    expect(confirmed).toBeTrue();
    expect(component.show()).toBeFalse();

    component.show.set(true);
    expect(() => component.cancelHandler()).not.toThrow();
    expect(cancelled).toBeTrue();
    expect(component.show()).toBeFalse();
  });
});
