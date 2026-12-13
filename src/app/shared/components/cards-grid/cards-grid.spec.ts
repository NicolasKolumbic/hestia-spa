import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CardsGrid, CardsGridPageChange } from './cards-grid';

@Component({
  standalone: true,
  imports: [CardsGrid],
  template: `
    <hta-cards-grid [items]="items" (pageChange)="lastPageChange = $event">
      <ng-template #content let-item>
        <div class="card-item">{{ item }}</div>
      </ng-template>
    </hta-cards-grid>
  `,
})
class CardsGridHostComponent {
  items = Array.from({ length: 25 }, (_, i) => `Item ${i + 1}`);
  lastPageChange: CardsGridPageChange | null = null;
}

describe('CardsGrid (HESTIA-BUG-045 pagination)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CardsGridHostComponent],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('slices client-side items across pages and emits pageChange', async () => {
    const fixture = TestBed.createComponent(CardsGridHostComponent);
    await fixture.whenStable();

    const grid = fixture.debugElement.query(By.directive(CardsGrid))
      .componentInstance as CardsGrid<string>;

    expect(grid.visibleItems().length).toBe(10);
    expect(grid.visibleItems()[0]).toBe('Item 1');

    grid.onPageChange({ first: 10, rows: 10, page: 1 });
    await fixture.whenStable();

    expect(grid.effectiveFirst()).toBe(10);
    expect(grid.visibleItems().length).toBe(10);
    expect(grid.visibleItems()[0]).toBe('Item 11');
    expect(fixture.componentInstance.lastPageChange).toEqual({
      currentPage: 2,
      rowsByPage: 10,
      first: 10,
    });
  });
});
