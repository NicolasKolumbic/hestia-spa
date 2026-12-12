import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccessManagmentScope } from './access-managment-scope';
import { PermissionScope } from '@core/domain/models/permission-scope';

describe('AccessManagmentScope', () => {
  let component: AccessManagmentScope;
  let fixture: ComponentFixture<AccessManagmentScope>;

  const createNode = (overrides: Partial<PermissionScope> = {}): PermissionScope => {
    const node = new PermissionScope({
      key: 'SITE:site-1',
      label: 'Casa',
      icon: '',
      data: { id: 'site-1', type: 'SITE' },
    });
    return Object.assign(node, overrides);
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccessManagmentScope],
    })
      .overrideComponent(AccessManagmentScope, {
        set: { template: '' },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AccessManagmentScope);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('nodes', []);
    fixture.detectChanges();
  });

  it('deduplicates additions and removes them cleanly when cleared before saving', () => {
    const node = createNode();

    component.updateRole('role-viewer', node);
    component.updateRole('role-operator', node);
    expect(component.updatedMembership().toAdd).toEqual([
      { roleId: 'role-operator', scopeId: 'site-1', scopeType: 'SITE' },
    ]);

    component.updateRole(null, node);
    expect(component.updatedMembership().toAdd).toEqual([]);
    expect(component.updatedMembership().toDelete).toEqual([]);
  });

  it('reconciles toUpdate and toDelete without duplicates or contradictions for existing assignments', () => {
    const node = createNode({ assignmentId: 'assign-1', roleId: 'role-viewer' });

    component.updateRole('role-operator', node);
    component.updateRole('role-admin', node);
    expect(component.updatedMembership().toUpdate).toEqual([
      { assignmentId: 'assign-1', roleId: 'role-admin' },
    ]);
    expect(component.updatedMembership().toDelete).toEqual([]);

    component.updateRole(null, node);
    expect(component.updatedMembership().toUpdate).toEqual([]);
    expect(component.updatedMembership().toDelete).toEqual(['assign-1']);

    component.updateRole('role-viewer', node);
    expect(component.updatedMembership().toDelete).toEqual([]);
    expect(component.updatedMembership().toUpdate).toEqual([
      { assignmentId: 'assign-1', roleId: 'role-viewer' },
    ]);
  });
});
