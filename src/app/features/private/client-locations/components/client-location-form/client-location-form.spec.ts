import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { ClientLocationForm } from './client-location-form';
import { SpaceService } from '@core/index';
import { Site } from '@core/domain/models/site';

describe('ClientLocationForm', () => {
  let component: ClientLocationForm;
  let fixture: ComponentFixture<ClientLocationForm>;
  let spaceServiceSpy: jasmine.SpyObj<SpaceService>;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    spaceServiceSpy = jasmine.createSpyObj<SpaceService>('SpaceService', [
      'findById',
      'create',
      'update',
    ]);
    spaceServiceSpy.create.and.returnValue(of({} as Site));
    spaceServiceSpy.update.and.returnValue(of({} as Site));

    routerSpy = jasmine.createSpyObj<Router>('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [ClientLocationForm],
      providers: [
        { provide: SpaceService, useValue: spaceServiceSpy },
        { provide: Router, useValue: routerSpy },
      ],
    })
      .overrideComponent(ClientLocationForm, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(ClientLocationForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('casts string latitude and longitude to numbers on create', () => {
    component.siteForm.setValue({
      name: 'Sede Córdoba',
      type: 'RESIDENTIAL',
      status: 'ACTIVE',
      addressLine: 'Av. Colón 123',
      city: 'Córdoba',
      province: 'Córdoba',
      latitude: '-31.4201',
      longitude: '-64.1888',
      postalCode: '5000',
    });

    component.saveSite();

    expect(spaceServiceSpy.create).toHaveBeenCalledWith(
      jasmine.objectContaining({
        latitude: -31.4201,
        longitude: -64.1888,
      })
    );
  });

  it('casts string coordinates to numbers on update and rejects non-numeric coordinates', () => {
    fixture.componentRef.setInput('id', '44444444-4444-4444-8444-444444444444');
    component.siteForm.setValue({
      name: 'Sede Córdoba',
      type: 'RESIDENTIAL',
      status: 'ACTIVE',
      addressLine: 'Av. Colón 123',
      city: 'Córdoba',
      province: 'Córdoba',
      latitude: 'not-a-number',
      longitude: '-64.1888',
      postalCode: '5000',
    });

    component.saveSite();
    expect(spaceServiceSpy.update).not.toHaveBeenCalled();
    expect(component.siteForm.get('latitude')?.errors).toEqual({ invalidCoordinate: true });

    component.siteForm.patchValue({ latitude: '0', longitude: '0' });
    component.siteForm.get('latitude')?.setErrors(null);
    component.saveSite();

    expect(spaceServiceSpy.update).toHaveBeenCalledWith(
      jasmine.objectContaining({
        id: '44444444-4444-4444-8444-444444444444',
        latitude: 0,
        longitude: 0,
      })
    );
  });
});
