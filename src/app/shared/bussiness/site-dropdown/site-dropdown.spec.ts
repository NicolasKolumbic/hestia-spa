import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of, Subject } from 'rxjs';
import { SiteCard, SpaceService } from '@core/index';
import { SiteType } from '@core/enums/site-type.enum';
import { SiteDropdown } from './site-dropdown';

describe('SiteDropdown (HESTIA-BUG-045 valid icons & single selection)', () => {
  let setSiteSpy: jasmine.Spy;
  let getAllSpy: jasmine.Spy;
  let sitesChangedSubject: Subject<void>;
  let currentMockSites: SiteCard[];

  beforeEach(async () => {
    localStorage.removeItem('hestia_last_site_id');
    setSiteSpy = jasmine.createSpy('setSite');
    sitesChangedSubject = new Subject<void>();
    currentMockSites = [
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
    getAllSpy = jasmine.createSpy('getAll').and.callFake(() => of({ items: currentMockSites }));

    await TestBed.configureTestingModule({
      imports: [SiteDropdown],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: SpaceService,
          useValue: {
            getAll: getAllSpy,
            setSite: setSiteSpy,
            sitesChanged$: sitesChangedSubject.asObservable(),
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

  it('reloads sites on sitesChanged$ and falls back when the active site is deleted', async () => {
    const fixture = TestBed.createComponent(SiteDropdown);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    expect(component.currentSite()?.id).toBe('site-1');

    // Delete currently active site-1
    currentMockSites = [currentMockSites[1]];
    sitesChangedSubject.next();
    await fixture.whenStable();

    expect(component.currentSite()?.id).toBe('site-2');
    expect(setSiteSpy).toHaveBeenCalledWith(jasmine.objectContaining({ siteId: 'site-2' }));

    // Delete last remaining site
    currentMockSites = [];
    sitesChangedSubject.next();
    await fixture.whenStable();

    expect(component.currentSite()).toBeNull();
    expect(setSiteSpy).toHaveBeenCalledWith(null);
  });
});
