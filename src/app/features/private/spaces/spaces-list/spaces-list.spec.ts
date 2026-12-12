import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';
import { SpacesList } from './spaces-list';
import { ZoneService } from 'src/app/core/services/zone.service';
import { DrawerManagerService } from '@shared/components/drawer/services/drawer-manager.service';
import { Zone } from 'src/app/core';
import { DrawerRef } from '@shared/components/drawer/interfaces/drawer-ref';

describe('SpacesList', () => {
  let component: SpacesList;
  let fixture: ComponentFixture<SpacesList>;
  let zoneServiceSpy: jasmine.SpyObj<ZoneService>;
  let messageServiceSpy: jasmine.SpyObj<MessageService>;
  let drawerManagerSpy: jasmine.SpyObj<DrawerManagerService>;

  const sampleZones: Zone[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      zoneId: '11111111-1111-4111-8111-111111111111',
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Living',
      icon: 'weekend',
      deviceCount: 0,
      temp: 0,
      lightsOn: 0,
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      zoneId: '33333333-3333-4333-8333-333333333333',
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Cocina',
      icon: 'kitchen',
      deviceCount: 0,
      temp: 0,
      lightsOn: 0,
    },
  ];

  beforeEach(async () => {
    zoneServiceSpy = jasmine.createSpyObj<ZoneService>('ZoneService', [
      'getAllZones',
      'createZone',
      'updateZone',
      'deleteZone',
    ]);
    zoneServiceSpy.getAllZones.and.returnValue(of(sampleZones));
    zoneServiceSpy.createZone.and.returnValue(of(sampleZones[0]));
    zoneServiceSpy.updateZone.and.returnValue(of(sampleZones[0]));
    zoneServiceSpy.deleteZone.and.returnValue(of(void 0));

    messageServiceSpy = jasmine.createSpyObj<MessageService>('MessageService', ['add']);
    drawerManagerSpy = jasmine.createSpyObj<DrawerManagerService>('DrawerManagerService', ['open']);

    await TestBed.configureTestingModule({
      imports: [SpacesList],
      providers: [
        { provide: ZoneService, useValue: zoneServiceSpy },
        { provide: MessageService, useValue: messageServiceSpy },
        { provide: DrawerManagerService, useValue: drawerManagerSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpacesList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates a space when the newSpace drawer confirms', () => {
    const confirmed$ = new Subject<Zone>();
    drawerManagerSpy.open.and.returnValue({
      confirmed: () => confirmed$.asObservable(),
    } as DrawerRef<Zone>);

    component.newSpace();
    confirmed$.next({
      name: 'Estudio',
      icon: 'desk',
      siteId: '22222222-2222-4222-8222-222222222222',
    } as Zone);

    expect(zoneServiceSpy.createZone).toHaveBeenCalledTimes(1);
    expect(messageServiceSpy.add).toHaveBeenCalledWith(
      jasmine.objectContaining({ severity: 'info', summary: 'Creado' })
    );
  });

  it('opens edit drawer with selected space and updates using its real UUID', () => {
    const confirmed$ = new Subject<Zone>();
    drawerManagerSpy.open.and.returnValue({
      confirmed: () => confirmed$.asObservable(),
    } as DrawerRef<Zone>);

    component.editHandler(sampleZones[0]);

    expect(drawerManagerSpy.open).toHaveBeenCalledWith(
      jasmine.objectContaining({
        title: 'Editar Habitación',
        inputs: { space: sampleZones[0] },
      })
    );

    confirmed$.next({
      name: 'Living Principal',
      icon: 'weekend',
      siteId: sampleZones[0].siteId,
    } as Zone);

    expect(zoneServiceSpy.updateZone).toHaveBeenCalledWith(
      jasmine.objectContaining({
        id: sampleZones[0].id,
        zoneId: sampleZones[0].zoneId,
        name: 'Living Principal',
      })
    );
  });

  it('does not show a success toast when deleteZone fails', () => {
    zoneServiceSpy.deleteZone.and.returnValue(throwError(() => new Error('HTTP 500')));

    component.deleteHandler(sampleZones[0]);

    expect(zoneServiceSpy.deleteZone).toHaveBeenCalledWith(sampleZones[0].zoneId);
    expect(messageServiceSpy.add).toHaveBeenCalledTimes(1);
    expect(messageServiceSpy.add).toHaveBeenCalledWith(
      jasmine.objectContaining({ severity: 'error' })
    );
  });

  it('filters spaces by search term', () => {
    component.searchHandler('coc');
    expect(component.filteredSpaces().map((s) => s.name)).toEqual(['Cocina']);

    component.searchHandler('');
    expect(component.filteredSpaces().length).toBe(2);
  });
});
