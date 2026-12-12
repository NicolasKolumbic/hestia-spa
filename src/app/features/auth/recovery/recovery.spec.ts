import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Recovery } from './recovery';

describe('Recovery (HESTIA-BUG-017 — no NG01050)', () => {
  let component: Recovery;
  let fixture: ComponentFixture<Recovery>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Recovery],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Recovery);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render with parent formGroup without throwing NG01050', () => {
    expect(component).toBeTruthy();
    const form = fixture.nativeElement.querySelector('form');
    expect(form).toBeTruthy();
    expect(component.submitted()).toBeFalse();
  });

  it('marks submitted signal when valid email is submitted', () => {
    component.recoveryForm.setValue({ email: 'ada@hestia.io' });
    component.onSubmit();
    expect(component.submitted()).toBeTrue();
  });
});
