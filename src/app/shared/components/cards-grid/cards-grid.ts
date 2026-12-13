import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, contentChild, input, output, signal, TemplateRef } from '@angular/core';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { Divider } from 'primeng/divider';
import { GridCardsPaginator } from '@shared/abstractions/grid-cards/grid-cards-paginator';

export interface CardsGridPageChange {
  currentPage: number;
  rowsByPage: number;
  first: number;
}

@Component({
  selector: 'hta-cards-grid',
  imports: [NgTemplateOutlet, PaginatorModule, Divider],
  templateUrl: './cards-grid.html',
  styleUrl: './cards-grid.css',
})
export class CardsGrid<T> {
  items = input.required<T[]>();
  emptyMessage = input<string>('');
  paginator = input<GridCardsPaginator | null | undefined>();

  pageChange = output<CardsGridPageChange>();

  contentTemplate = contentChild.required<TemplateRef<any>>('content');
  emptyTemplate = contentChild<TemplateRef<any>>('emptyContent');

  first = signal<number>(0);
  rows = signal<number>(10);

  effectiveRows = computed(() => this.paginator()?.rowsByPage ?? this.rows());
  effectiveTotalRecords = computed(() => this.paginator()?.totalCount ?? this.items().length);
  effectiveFirst = computed(() => {
    const serverPaginator = this.paginator();
    if (serverPaginator) {
      const page = Math.max(1, serverPaginator.currentPage ?? 1);
      const pageSize = Math.max(1, serverPaginator.rowsByPage ?? 10);
      return (page - 1) * pageSize;
    }

    const total = this.items().length;
    if (total === 0) {
      return 0;
    }
    const pageSize = Math.max(1, this.rows());
    const currentFirst = this.first();
    return currentFirst >= total
      ? Math.max(0, Math.floor((total - 1) / pageSize) * pageSize)
      : currentFirst;
  });

  visibleItems = computed<T[]>(() => {
    const list = this.items();
    if (this.paginator()) {
      return list;
    }
    const start = this.effectiveFirst();
    return list.slice(start, start + Math.max(1, this.rows()));
  });

  onPageChange(event: PaginatorState): void {
    const nextRows = Math.max(1, event.rows ?? this.effectiveRows());
    const nextFirst = Math.max(0, event.first ?? 0);
    const nextPage = (event.page ?? Math.floor(nextFirst / nextRows)) + 1;

    this.rows.set(nextRows);
    this.first.set(nextFirst);
    this.pageChange.emit({
      currentPage: nextPage,
      rowsByPage: nextRows,
      first: nextFirst,
    });
  }
}
