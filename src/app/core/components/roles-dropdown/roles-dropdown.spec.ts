import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Environment } from '@core/services/environment';
import { RoleDto } from '@core/domain/dtos/role.dto';
import { RolesDropdown } from './roles-dropdown';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RolesDropdown],
  template: `
    <hta-roles-dropdown [formControl]="c1" (changes)="changesCount = changesCount + 1" />
    <hta-roles-dropdown [formControl]="c2" />
    <hta-roles-dropdown [formControl]="c3" />
  `,
})
class ThreeRolesDropdownHost {
  c1 = new FormControl<string>('');
  c2 = new FormControl<string>('');
  c3 = new FormControl<string>('');
  changesCount = 0;
}

describe('RolesDropdown (HESTIA-BUG-040 deduplication & cleanup)', () => {
  let fixture: ComponentFixture<ThreeRolesDropdownHost>;
  let httpMock: HttpTestingController;
  let rolesUrl: string;

  const mockRoles: RoleDto[] = [
    { id: 'r1', name: 'ADMIN', description: 'Admin role', permissions: [] },
    { id: 'r2', name: 'VIEWER', description: 'Viewer role', permissions: [] },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ThreeRolesDropdownHost],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    rolesUrl = `${TestBed.inject(Environment).apiUrl}/roles`;
    fixture = TestBed.createComponent(ThreeRolesDropdownHost);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('issues exactly one GET /roles request when 3 RolesDropdown instances mount together', () => {
    const req = httpMock.expectOne(rolesUrl);
    expect(req.request.method).toBe('GET');
    req.flush(mockRoles);
  });

  it('unsubscribes from control valueChanges when destroyed', () => {
    httpMock.expectOne(rolesUrl).flush(mockRoles);

    const host = fixture.componentInstance;
    host.c1.setValue('r1');
    expect(host.changesCount).toBe(1);

    fixture.destroy();

    host.c1.setValue('r2');
    expect(host.changesCount).toBe(1);
  });
});
