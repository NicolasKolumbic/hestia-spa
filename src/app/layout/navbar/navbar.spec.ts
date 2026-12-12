import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { TranslateService } from '@ngx-translate/core';
import { AccessManagmentService } from '@features/private/access-managment/services/access-managment.service';
import { Navbar } from './navbar';

describe('Navbar', () => {
  let accessServiceSpy: jasmine.SpyObj<AccessManagmentService>;
  let langChange$: Subject<unknown>;

  const createComponent = async (): Promise<ComponentFixture<Navbar>> => {
    langChange$ = new Subject<unknown>();

    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [
        { provide: AccessManagmentService, useValue: accessServiceSpy },
        {
          provide: TranslateService,
          useValue: {
            instant: (key: string) => key,
            onLangChange: langChange$.asObservable(),
          },
        },
      ],
    })
      .overrideComponent(Navbar, {
        set: { template: '' },
      })
      .compileComponents();

    const fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
    return fixture;
  };

  it('hides SECTIONS.ADMIN when user does not have elevated access', async () => {
    accessServiceSpy = jasmine.createSpyObj<AccessManagmentService>('AccessManagmentService', [
      'hasHigherAccess',
    ]);
    accessServiceSpy.hasHigherAccess.and.returnValue(of({ hasAccess: false }));

    const fixture = await createComponent();
    const labels = fixture.componentInstance.items().map((item) => item.label);

    expect(labels).toContain('MENU.MAIN');
    expect(labels).not.toContain('SECTIONS.ADMIN');
  });

  it('shows SECTIONS.ADMIN when user has elevated access', async () => {
    accessServiceSpy = jasmine.createSpyObj<AccessManagmentService>('AccessManagmentService', [
      'hasHigherAccess',
    ]);
    accessServiceSpy.hasHigherAccess.and.returnValue(of({ hasAccess: true }));

    const fixture = await createComponent();
    const labels = fixture.componentInstance.items().map((item) => item.label);

    expect(labels).toContain('MENU.MAIN');
    expect(labels).toContain('SECTIONS.ADMIN');
  });

  it('keeps regular menu items visible and hides SECTIONS.ADMIN on error (fail-closed)', async () => {
    accessServiceSpy = jasmine.createSpyObj<AccessManagmentService>('AccessManagmentService', [
      'hasHigherAccess',
    ]);
    accessServiceSpy.hasHigherAccess.and.returnValue(throwError(() => new Error('HTTP 500')));

    const fixture = await createComponent();
    const labels = fixture.componentInstance.items().map((item) => item.label);

    expect(labels).toContain('MENU.MAIN');
    expect(labels).not.toContain('SECTIONS.ADMIN');
  });
});
