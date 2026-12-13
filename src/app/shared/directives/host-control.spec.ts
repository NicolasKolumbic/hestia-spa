import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule, NgModel } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { HostControl } from './host-control';

@Component({
  standalone: true,
  imports: [FormsModule, HostControl],
  template: `<div htaHostControl [(ngModel)]="value"></div>`,
})
class HostControlTestHost {
  value = 'initial';
}

describe('HostControl (HESTIA-BUG-040 RxJS cleanup)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostControlTestHost],
    }).compileComponents();
  });

  it('unsubscribes from NgModel valueChanges when destroyed', () => {
    const fixture = TestBed.createComponent(HostControlTestHost);
    fixture.detectChanges();

    const debugEl = fixture.debugElement.query(By.directive(HostControl));
    const ngModel = debugEl.injector.get(NgModel);
    const updateSpy = spyOn(ngModel, 'viewToModelUpdate').and.callThrough();

    ngModel.control.setValue('updated');
    expect(updateSpy).toHaveBeenCalledWith('updated');

    updateSpy.calls.reset();
    fixture.destroy();

    ngModel.control.setValue('after-destroy');
    expect(updateSpy).not.toHaveBeenCalled();
  });
});
