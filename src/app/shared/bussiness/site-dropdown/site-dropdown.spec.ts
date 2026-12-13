import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SiteCard, SpaceService } from '@core/index';
import { SiteType } from '@core/enums/site-type.enum';
import { SiteDropdown } from './site-dropdown';

describe('SiteDropdown (HESTIA-BUG-045 valid icons & single selection)', () => {
  let setSiteSpy: jasmine.Spy;

  beforeEach(async () => {
    setSiteSpy = jasmine.createSpy('setSite');
    const mockSites: SiteCard[] = [
      {
        siteId: 'site-1',
        name: 'Oficina Central',
        type: SiteType.COMMERCIAL,
      } as SiteCard,
      {
        siteId: 'site-2',
        name: 'Casa',
        type: SiteType.RESIDENTIAL,
      } as SiteCard,
    ];

    await TestBed.configureTestingModule({
      imports: [SiteDropdown],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: SpaceService,
          useValue: {
            getAll: () => of({ items: mockSites }),
            setSite: setSiteSpy,
          },
        },
      ],
    })
      .overrideComponent(SiteDropdown, {
        set: {
          imports: [],
          template: '<div>{{ currentSite()?.icon }}</div>',
        },
      })
      .compileComponents();
  });

  it('uses valid Material icon name for COMMERCIAL sites and avoids duplicate command handlers', async () => {
    const fixture = TestBed.createComponent(SiteDropdown);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    const commercialItem = component.menuItems().find((i) => i.id === 'site-1');
    expect(commercialItem?.icon).toBe('business');
    expect(commercialItem?.command).toBeUndefined();

    setSiteSpy.calls.reset();
    const secondItem = component.menuItems().find((i) => i.id === 'site-2')!;
    component.selectSite(secondItem);
    expect(setSiteSpy).toHaveBeenCalledTimes(1);
    expect(component.currentSite()?.id).toBe('site-2');
  });
});
