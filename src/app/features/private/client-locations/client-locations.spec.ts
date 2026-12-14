import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SiteCard, SpaceService } from '@core/index';
import { SiteType } from '@core/enums/site-type.enum';
import { ClientLocations } from './client-locations';

describe('ClientLocations', () => {
  let component: ClientLocations;
  let fixture: ComponentFixture<ClientLocations>;
  let mockSpaceService: any;
  let mockMessageService: any;
  let currentSites: SiteCard[];

  const site1 = {
    siteId: 'site-1',
    name: 'Casa Rosario',
    address: 'Av. Pellegrini 123',
    city: 'Rosario',
    type: SiteType.RESIDENTIAL,
    isActive: true,
    latitude: -32.95,
    longitude: -60.65,
  } as SiteCard;

  const site2 = {
    siteId: 'site-2',
    name: 'Oficina Centro',
    address: 'Córdoba 500',
    city: 'Rosario',
    type: SiteType.OFFICE,
    isActive: true,
    latitude: -32.94,
    longitude: -60.63,
  } as SiteCard;

  beforeEach(async () => {
    currentSites = [site1, site2];

    mockSpaceService = {
      getAll: jasmine.createSpy('getAll').and.callFake(() => of({ items: currentSites })),
      delete: jasmine.createSpy('delete').and.callFake(() => {
        currentSites = [site2];
        return of(void 0);
      }),
    };

    mockMessageService = {
      add: jasmine.createSpy('add'),
    };

    await TestBed.configureTestingModule({
      imports: [ClientLocations],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        { provide: SpaceService, useValue: mockSpaceService },
        { provide: MessageService, useValue: mockMessageService },
      ],
    })
      .overrideComponent(ClientLocations, {
        set: {
          imports: [],
          template: '<div></div>',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ClientLocations);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load sites with first site selected', () => {
    expect(component).toBeTruthy();
    expect(component.sites().length).toBe(2);
    expect(component.selectedSite()?.siteId).toBe('site-1');
  });

  it('should confirm and delete selected site, then re-select remaining site', () => {
    const confirmationService = fixture.debugElement.injector.get(ConfirmationService);
    const confirmSpy = spyOn(confirmationService, 'confirm').and.callFake((config: any) => {
      config.accept?.();
      return confirmationService;
    });

    component.confirmDeleteSite(site1);

    expect(confirmSpy).toHaveBeenCalled();
    expect(mockSpaceService.delete).toHaveBeenCalledWith('site-1');
    expect(component.deletingSiteId()).toBeNull();
    expect(component.sites().length).toBe(1);
    expect(component.selectedSite()?.siteId).toBe('site-2');
    expect(mockMessageService.add).toHaveBeenCalledWith(
      jasmine.objectContaining({ severity: 'success', summary: 'Sitio eliminado' }),
    );
  });

  it('should show error toast and reset deletingSiteId when delete fails', () => {
    mockSpaceService.delete.and.returnValue(
      throwError(() => ({ error: { message: 'Permiso denegado' } })),
    );

    component.deleteSite(site1);

    expect(component.deletingSiteId()).toBeNull();
    expect(mockMessageService.add).toHaveBeenCalledWith(
      jasmine.objectContaining({ severity: 'error', detail: 'Permiso denegado' }),
    );
  });
});
