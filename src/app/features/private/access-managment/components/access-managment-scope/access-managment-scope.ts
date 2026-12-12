import { Component, input, output, model, signal } from '@angular/core';
import { TreeTableModule } from 'primeng/treetable';
import { RolesDropdown } from "@core/components/roles-dropdown/roles-dropdown";
import { PermissionScope } from '@core/domain/models/permission-scope';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { UpdatePermissionRequestDto } from '../../interfaces/update-permission-request.dto';

@Component({
  selector: 'hta-access-managment-scope',
  imports: [
    FormsModule,
    TreeTableModule,
    TableModule,
    RolesDropdown,
  ],
  templateUrl: './access-managment-scope.html',
  styleUrl: './access-managment-scope.css',
})
export class AccessManagmentScope {
  nodes = input.required<PermissionScope[]>();
  selectedNodes = model<PermissionScope[]>([]);
  readonly = input<boolean>(false);

  updatedMembership = signal<UpdatePermissionRequestDto>({ toAdd: [], toDelete: [], toUpdate: [] });

  update = output<UpdatePermissionRequestDto>();

  updateRole(roleId: string | null, node: PermissionScope) {

    node.roleId = roleId;
    if (!roleId) {
      this.#delete(node);
    } else if (node.assignmentId) {
      this.#update(node, roleId);
    } else {
      this.#add(node);
    }
    this.update.emit(this.updatedMembership());
  }

  #delete(node: PermissionScope): void {
    node.checked = false;

    this.updatedMembership.update((request) => {
      const toAdd = (request.toAdd ?? []).filter(
        (item) => !(item.scopeId === node.targetId && item.scopeType === node.type)
      );

      if (!node.assignmentId) {
        return {
          ...request,
          toAdd,
        };
      }

      const toUpdate = (request.toUpdate ?? []).filter(
        (item) => item.assignmentId !== node.assignmentId
      );
      const existingDeletes = request.toDelete ?? [];
      const toDelete = existingDeletes.includes(node.assignmentId)
        ? existingDeletes
        : [...existingDeletes, node.assignmentId];

      return {
        ...request,
        toAdd,
        toUpdate,
        toDelete,
      };
    });

    this.selectedNodes.update((nodes) => nodes.filter((n) => n.key !== node.key));
  }

  #update(node: PermissionScope, roleId: string): void {
    node.checked = true;
    const assignmentId = node.assignmentId!;

    this.updatedMembership.update((request) => {
      const toDelete = (request.toDelete ?? []).filter((id) => id !== assignmentId);
      const existingUpdates = request.toUpdate ?? [];
      const hasEntry = existingUpdates.some((item) => item.assignmentId === assignmentId);
      const toUpdate = hasEntry
        ? existingUpdates.map((item) =>
            item.assignmentId === assignmentId ? { assignmentId, roleId } : item
          )
        : [...existingUpdates, { assignmentId, roleId }];

      return {
        ...request,
        toDelete,
        toUpdate,
      };
    });

    this.#upsertSelectedNode(node);
  }

  #add(node: PermissionScope): void {
    node.checked = true;
    const entry = {
      roleId: node.roleId!,
      scopeId: node.targetId!,
      scopeType: node.type!,
    };

    this.updatedMembership.update((request) => {
      const existingAdds = request.toAdd ?? [];
      const hasEntry = existingAdds.some(
        (item) => item.scopeId === entry.scopeId && item.scopeType === entry.scopeType
      );
      const toAdd = hasEntry
        ? existingAdds.map((item) =>
            item.scopeId === entry.scopeId && item.scopeType === entry.scopeType ? entry : item
          )
        : [...existingAdds, entry];

      return {
        ...request,
        toAdd,
      };
    });

    this.#upsertSelectedNode(node);
  }

  #upsertSelectedNode(node: PermissionScope): void {
    this.selectedNodes.update((nodes) => {
      const exists = nodes.some((n) => n.key === node.key);
      if (exists) {
        return nodes.map((n) => (n.key === node.key ? node : n));
      }
      return [...nodes, node];
    });
  }
}
