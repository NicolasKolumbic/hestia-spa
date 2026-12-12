import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AccessManagment } from './access-managment';
import { AccessManagmentService } from './services/access-managment.service';
import { DrawerManagerService } from '@shared/components/drawer/services/drawer-manager.service';
import { GridResponse } from '@core/domain/interfaces/grid-response.interface';
import { UserManagment } from './models/user-managment';

describe('AccessManagment', () => {
  let component: AccessManagment;
  let fixture: ComponentFixture<AccessManagment>;
  let accessServiceSpy: jasmine.SpyObj<AccessManagmentService>;

  const emptyResponse: GridResponse<UserManagment> = {
    currenPage: 1,
    hasNext: false,
    items: [],
    total: 0,
  };

  beforeEach(async () => {
    accessServiceSpy = jasmine.createSpyObj<AccessManagmentService>('AccessManagmentService', [
      'listUsers',
      'inviteUser',
    ]);
    accessServiceSpy.listUsers.and.returnValue(of(emptyResponse));

    await TestBed.configureTestingModule({
      imports: [AccessManagment],
      providers: [
        { provide: AccessManagmentService, useValue: accessServiceSpy },
        { provide: DrawerManagerService, useValue: jasmine.createSpyObj('DrawerManagerService', ['open']) },
      ],
    })
      .overrideComponent(AccessManagment, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AccessManagment);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('triggers listUsers on init, searchHandler, updateFilterHandler, and clearFilters', () => {
    expect(accessServiceSpy.listUsers).toHaveBeenCalledTimes(1);

    component.searchHandler('ada');
    expect(accessServiceSpy.listUsers).toHaveBeenCalledWith(
      jasmine.objectContaining({ search: 'ada' })
    );

    component.updateFilterHandler({
      role: ['operator'],
      status: ['active'],
      scopeType: ['SITE'],
    });
    expect(accessServiceSpy.listUsers).toHaveBeenCalledWith(
      jasmine.objectContaining({
        search: 'ada',
        roleCode: ['operator'],
        status: ['active'],
        scopeType: ['SITE'],
      })
    );

    component.clearFilters();
    expect(accessServiceSpy.listUsers).toHaveBeenCalledWith(
      jasmine.objectContaining({
        search: undefined,
        roleCode: [],
        status: [],
        scopeType: [],
      })
    );
  });
});
