import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SiteCard, SpaceService } from '@core/index';
import { SiteType } from '@core/enums/site-type.enum';
import { ClientLocationCard } from './client-location-card';

describe('ClientLocationCard', () => {
  let component: ClientLocationCard;
  let fixture: ComponentFixture<ClientLocationCard>;

  const mockSite = {
    siteId: 'site-1',
    name: 'Casa Rosario',
    address: 'Av. Pellegrini 123',
    city: 'Rosario',
    type: SiteType.RESIDENTIAL,
    isActive: true,
    latitude: -32.95,
    longitude: -60.65,
  } as SiteCard;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientLocationCard],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        {
          provide: SpaceService,
          useValue: {
            active: jasmine.createSpy('active').and.returnValue(of({})),
            inative: jasmine.createSpy('inative').and.returnValue(of({})),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientLocationCard);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('site', mockSite);
    fixture.detectChanges();
  });

  it('should create and emit deleteSite when requestDelete is triggered', () => {
    expect(component).toBeTruthy();
    const deleteSpy = jasmine.createSpy('deleteSite');
    component.deleteSite.subscribe(deleteSpy);

    component.requestDelete();

    expect(deleteSpy).toHaveBeenCalledWith(mockSite);
  });

  it('should disable delete button when deleting input is true', () => {
    fixture.componentRef.setInput('deleting', true);
    fixture.detectChanges();

    const deleteButton = fixture.nativeElement.querySelector('button[aria-label="Eliminar sitio"]') as HTMLButtonElement;
    expect(deleteButton).toBeTruthy();
    expect(deleteButton.disabled).toBeTrue();
  });
});
