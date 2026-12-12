import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { UserDetailForm } from './user-detail-form';
import { SpaceService } from '@core/index';
import { AccessManagmentService } from '../../services/access-managment.service';
import { PermissionScope } from '@core/domain/models/permission-scope';
import { DrawerContext } from '@shared/components/drawer/models/drawer-context';
import { UserManagment } from '../../models/user-managment';

describe('UserDetailForm', () => {
  let component: UserDetailForm;
  let fixture: ComponentFixture<UserDetailForm>;
  let spaceServiceSpy: jasmine.SpyObj<SpaceService>;
  let accessServiceSpy: jasmine.SpyObj<AccessManagmentService>;
  let drawerRef: DrawerContext<unknown>;

  const buildTopology = (): PermissionScope[] => [
    new PermissionScope({
      key: 'SITE:site-1',
      label: 'Casa',
      icon: 'icon-site',
      data: { id: 'site-1', type: 'SITE' },
      children: [
        {
          key: 'ZONE:zone-1',
          label: 'Living',
          icon: 'weekend',
          data: { id: 'zone-1', type: 'ZONE' },
          children: [
            {
              key: 'DEVICE:dev-1',
              label: 'Luz 1',
              icon: '',
              data: { id: 'dev-1', type: 'DEVICE' },
              selectable: true,
            },
          ],
        },
      ],
    }),
  ];

  beforeEach(async () => {
    drawerRef = new DrawerContext({
      component: UserDetailForm,
      title: 'Invitar',
    });

    spaceServiceSpy = jasmine.createSpyObj<SpaceService>('SpaceService', ['getTopology']);
    spaceServiceSpy.getTopology.and.callFake(() => of(buildTopology()));

    accessServiceSpy = jasmine.createSpyObj<AccessManagmentService>('AccessManagmentService', [
      'getAssigmentsByUser',
    ]);
    accessServiceSpy.getAssigmentsByUser.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [UserDetailForm],
      providers: [
        { provide: SpaceService, useValue: spaceServiceSpy },
        { provide: AccessManagmentService, useValue: accessServiceSpy },
      ],
    })
      .overrideComponent(UserDetailForm, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(UserDetailForm);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('drawerRef', drawerRef);
  });

  it('does not crash or query assignments when inviting a new user (accessUser is null)', () => {
    fixture.detectChanges();

    expect(accessServiceSpy.getAssigmentsByUser).not.toHaveBeenCalled();
    expect(component.topologyNodes().length).toBe(1);
    expect(component.selectedPermission()).toEqual([]);
  });

  it('recursively hydrates nested ZONE and DEVICE assignments in edit mode', () => {
    accessServiceSpy.getAssigmentsByUser.and.returnValue(
      of([
        {
          assignmentId: 'assign-zone-1',
          roleId: 'role-op',
          scopeId: 'zone-1',
          scopeType: 'ZONE',
        },
        {
          assignmentId: 'assign-dev-1',
          roleId: 'role-viewer',
          scopeId: 'dev-1',
          scopeType: 'DEVICE',
        },
      ])
    );

    fixture.componentRef.setInput('accessUser', {
      userId: 'user-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@hestia.io',
    } as unknown as UserManagment);
    fixture.componentRef.setInput('isEditing', true);

    fixture.detectChanges();

    expect(accessServiceSpy.getAssigmentsByUser).toHaveBeenCalledWith('user-1');
    expect(component.selectedPermission().map((p) => p.key)).toEqual([
      'ZONE:zone-1',
      'DEVICE:dev-1',
    ]);
    expect(component.selectedPermission()[0].assignmentId).toBe('assign-zone-1');
    expect(component.selectedPermission()[1].roleId).toBe('role-viewer');
  });
});
