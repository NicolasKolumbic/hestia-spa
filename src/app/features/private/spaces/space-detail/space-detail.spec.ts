import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SpaceDetail } from './space-detail';
import { SpaceService, Zone } from 'src/app/core';
import { DrawerContext } from '@shared/components/drawer/models/drawer-context';

describe('SpaceDetail', () => {
  let component: SpaceDetail;
  let fixture: ComponentFixture<SpaceDetail>;
  let drawerRef: DrawerContext<Zone>;

  beforeEach(async () => {
    drawerRef = new DrawerContext<Zone>({
      component: SpaceDetail,
      title: 'Habitación',
    });

    await TestBed.configureTestingModule({
      imports: [SpaceDetail],
      providers: [
        {
          provide: SpaceService,
          useValue: {
            selectedSite$: of(null),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SpaceDetail);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('drawerRef', drawerRef);
  });

  it('registers drawerRef.getData so drawer confirmation emits the form payload', () => {
    fixture.detectChanges();
    component.spaceForm.setValue({
      name: 'Dormitorio',
      icon: 'bed',
      siteId: '22222222-2222-4222-8222-222222222222',
      zoneId: null,
    });

    let emitted: Zone | undefined;
    drawerRef.confirmed().subscribe((value) => {
      emitted = value;
    });
    drawerRef.emit();

    expect(emitted).toEqual(
      jasmine.objectContaining({
        name: 'Dormitorio',
        icon: 'bed',
        siteId: '22222222-2222-4222-8222-222222222222',
      })
    );
  });

  it('patches zoneId from id and keeps existing siteId during edit when selectedSite$ is null', () => {
    fixture.componentRef.setInput('space', {
      id: '11111111-1111-4111-8111-111111111111',
      siteId: '22222222-2222-4222-8222-222222222222',
      name: 'Living',
      icon: 'weekend',
    } as Zone);

    fixture.detectChanges();

    expect(component.spaceForm.value).toEqual({
      name: 'Living',
      icon: 'weekend',
      siteId: '22222222-2222-4222-8222-222222222222',
      zoneId: '11111111-1111-4111-8111-111111111111',
    });
  });
});
