import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Event as RouterEvent, NavigationEnd, Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { of, Subject } from 'rxjs';
import { DashboardLayout } from './dashboard-layout';

describe('DashboardLayout (HESTIA-BUG-040 RxJS cleanup)', () => {
  let component: DashboardLayout;
  let fixture: ComponentFixture<DashboardLayout>;
  let routerEvents$: Subject<RouterEvent>;

  beforeEach(async () => {
    routerEvents$ = new Subject<RouterEvent>();

    await TestBed.configureTestingModule({
      imports: [DashboardLayout],
      providers: [
        {
          provide: Router,
          useValue: {
            url: '/app/dashboard',
            events: routerEvents$.asObservable(),
          },
        },
        {
          provide: TranslateService,
          useValue: {
            stream: (key: string) => of(key),
          },
        },
      ],
    })
      .overrideComponent(DashboardLayout, {
        set: {
          imports: [],
          template: '<h1>{{ pageTitle() }}</h1>',
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(DashboardLayout);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and set initial pageTitle', () => {
    expect(component).toBeTruthy();
    expect(component.pageTitle()).toBe('SECTIONS.DASHBOARD');
  });

  it('unsubscribes from router.events upon destroy', () => {
    expect(routerEvents$.observed).toBeTrue();

    routerEvents$.next(new NavigationEnd(1, '/app/espacios', '/app/espacios'));
    expect(component.pageTitle()).toBe('SECTIONS.SPACES');

    fixture.destroy();

    expect(routerEvents$.observed).toBeFalse();
    routerEvents$.next(new NavigationEnd(2, '/app/configuracion', '/app/configuracion'));
    expect(component.pageTitle()).toBe('SECTIONS.SPACES');
  });
});
