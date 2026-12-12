import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormBuilder, FormsModule, Validators } from '@angular/forms';
import { DrawerBody } from '@shared/components/drawer/interfaces/drawer-body';
import { DrawerRef } from '@shared/components/drawer/interfaces/drawer-ref';
import { FloatLabelInput } from "@shared/components/float-label-input/float-label-input";
import { ReactiveFormsModule } from '@angular/forms';
import { SpaceService } from '@core/index';
import { AccessManagmentScope } from '../access-managment-scope/access-managment-scope';
import { Checkbox } from 'primeng/checkbox';
import { PermissionScope } from '@core/domain/models/permission-scope';
import { UserManagment } from '../../models/user-managment';
import { AccessManagmentService } from '../../services/access-managment.service';
import { InviteUserPayload } from '../../interfaces/invite-user-payload.interface';
import { PermissionDto } from '../../interfaces/permission-dto';
import { map, Observable, of, switchMap } from 'rxjs';
import { UpdatePermissionRequestDto } from '../../interfaces/update-permission-request.dto';

@Component({
  selector: 'hta-user-detail-form',
  imports: [
    ReactiveFormsModule, FloatLabelInput, AccessManagmentScope, Checkbox, FormsModule
  ],
  templateUrl: './user-detail-form.html',
  styleUrl: './user-detail-form.css',
})
export class UserDetailForm implements DrawerBody, OnInit {
  drawerRef = input.required<DrawerRef>();
  accessUser = input<UserManagment | null>();
  isReadonly = input<boolean>(false);
  isEditing = input<boolean>(false);

  #formBuilder = inject(FormBuilder);
  #spacesService = inject(SpaceService);
  #accessManagmentService = inject(AccessManagmentService);

  topologyNodes = signal<PermissionScope[]>([]);
  invitationForm = this.#formBuilder.group({
    firstName: ['', Validators.required],
    lastName: ['', Validators.required],
    email: ['', Validators.required],
    totalClient: [false]
  });

  selectedPermission = signal<PermissionScope[]>([]);
  updatePermission = signal<UpdatePermissionRequestDto | undefined>(undefined);

  ngOnInit(): void {
    this.#spacesService.getTopology().pipe(switchMap((nodes: PermissionScope[]) => {
      return this.#patchUserFormAndNodes(nodes);
    })).pipe(map((permissions: PermissionDto[]) => {
      return this.#patchSelectedPermission(permissions);
    })).subscribe();

    this.drawerRef().getData(() => {
      if (this.isEditing()) {
        return this.#updatePermission();
      }
      return this.#addPermissions();
    });
  }

  onScopeUpdate(permissions: UpdatePermissionRequestDto) {
    this.updatePermission.set(permissions);
  }

  #patchUserFormAndNodes(nodes: PermissionScope[]): Observable<PermissionDto[]> {
    const currentUser = this.accessUser();
    this.invitationForm.patchValue({
      firstName: currentUser?.firstName ?? '',
      lastName: currentUser?.lastName ?? '',
      email: currentUser?.email ?? '',
      totalClient: false
    });

    this.topologyNodes.set(nodes);

    if (!currentUser?.userId) {
      return of([]);
    }

    return this.#accessManagmentService.getAssigmentsByUser(currentUser.userId);
  }

  #patchSelectedPermission(permissions: PermissionDto[]) {
    const selectedPermissions: PermissionScope[] = [];

    const walk = (nodes: PermissionScope[]): void => {
      for (const node of nodes) {
        const permission = permissions.find(
          ({ scopeId, scopeType }: PermissionDto) => scopeId === node.targetId && scopeType === node.type
        );
        if (permission) {
          node.roleId = permission.roleId;
          node.assignmentId = permission.assignmentId;
          node.checked = true;
          selectedPermissions.push(node);
        } else {
          node.checked = false;
        }
        if (node.children?.length) {
          walk(node.children);
        }
      }
    };

    walk(this.topologyNodes());
    this.selectedPermission.set(selectedPermissions);

    return selectedPermissions;
  }

  #addPermissions(): InviteUserPayload {
    const { firstName, lastName, email } = this.invitationForm.getRawValue();
    const validPermissions = (this.selectedPermission() ?? [])
      .filter((permission: PermissionScope) => !!permission.roleId && !!permission.targetId && !!permission.type)
      .map((permission: PermissionScope) => permission.toRequestDto());

    return {
      firstName: firstName ?? '',
      lastName: lastName ?? '',
      email: email ?? '',
      permissions: validPermissions,
    } as InviteUserPayload;
  }

  #updatePermission(): UpdatePermissionRequestDto {
    const request: UpdatePermissionRequestDto = {};
    const { firstName, lastName } = this.invitationForm.getRawValue();
    const pendingDiff = this.updatePermission();

    if (pendingDiff) {
      if (pendingDiff.toDelete?.length) {
        request.toDelete = pendingDiff.toDelete;
      }
      if (pendingDiff.toUpdate?.length) {
        request.toUpdate = pendingDiff.toUpdate;
      }
      if (pendingDiff.toAdd?.length) {
        request.toAdd = pendingDiff.toAdd;
      }
    }

    request["userId"] = this.accessUser()?.userId;

    if (firstName) {
      request["firstName"] = firstName;
    }
    if (lastName) {
      request["lastName"] = lastName;
    }

    return request;
  }
}
