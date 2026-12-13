import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { Drawer } from './drawer';
import { InternalDrawer } from './interfaces/internal-drawer';
import { DrawerManagerService } from './services/drawer-manager.service';

describe('Drawer (HESTIA-BUG-040 RxJS cleanup)', () => {
  let component: Drawer;
  let fixture: ComponentFixture<Drawer>;
  let onDrawerOpen$: Subject<InternalDrawer<unknown>>;

  beforeEach(async () => {
    onDrawerOpen$ = new Subject<InternalDrawer<unknown>>();

    await TestBed.configureTestingModule({
      imports: [Drawer],
      providers: [
        {
          provide: DrawerManagerService,
          useValue: {
            onDrawerOpen$: onDrawerOpen$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Drawer);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('unsubscribes from DrawerManagerService.onDrawerOpen$ upon destroy', () => {
    expect(onDrawerOpen$.observed).toBeTrue();

    fixture.destroy();

    expect(onDrawerOpen$.observed).toBeFalse();
  });
});
