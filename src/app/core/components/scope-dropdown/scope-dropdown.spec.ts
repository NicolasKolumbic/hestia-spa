import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { HostControl } from '@shared/directives/host-control';
import { ScopeDropdown } from './scope-dropdown';

describe('ScopeDropdown', () => {
  let component: ScopeDropdown;
  let fixture: ComponentFixture<ScopeDropdown>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScopeDropdown],
      providers: [
        {
          provide: HostControl,
          useValue: {
            control: new FormControl(''),
            setValue: jasmine.createSpy('setValue'),
          },
        },
      ],
    })
      .overrideComponent(ScopeDropdown, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ScopeDropdown);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('exposes canonical ScopeType enum values expected by backend', () => {
    expect(component.options.map((o) => o.value)).toEqual([
      'CLIENT',
      'SITE',
      'ZONE',
      'DEVICE',
    ]);
  });
});
