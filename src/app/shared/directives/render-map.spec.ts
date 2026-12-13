import { Component } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { buildSafePopupElement, RenderMap } from './render-map';

@Component({
  standalone: true,
  imports: [RenderMap],
  template: `<div htaRenderMap [lat]="-32.8588" [lng]="-60.8558" [name]="'Casa'" style="width: 300px; height: 200px"></div>`,
})
class RenderMapHostComponent {}

describe('RenderMap (HESTIA-BUG-012 XSS Prevention)', () => {
  it('renders plain site name inside a <b> element using textContent', () => {
    const el = buildSafePopupElement('Casa Principal');

    expect(el.tagName).toBe('B');
    expect(el.textContent).toBe('Casa Principal');
    expect(el.children.length).toBe(0);
  });

  it('escapes HTML/script payloads as literal text without creating DOM child nodes', () => {
    const payload = '<img src=x onerror=alert(1)><script>alert(2)</script>';
    const el = buildSafePopupElement(payload);

    expect(el.tagName).toBe('B');
    expect(el.textContent).toBe(payload);
    expect(el.children.length).toBe(0);
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('script')).toBeNull();
  });
});

describe('RenderMap (HESTIA-BUG-040 Leaflet cleanup)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RenderMapHostComponent],
    }).compileComponents();
  });

  it('removes the Leaflet map and cleans container state on destroy', fakeAsync(() => {
    const fixture = TestBed.createComponent(RenderMapHostComponent);
    fixture.detectChanges();
    tick(150);

    const container = fixture.nativeElement.querySelector('[htaRenderMap]') as HTMLElement & {
      _leaflet_id?: number;
    };
    expect(container._leaflet_id).toBeDefined();
    expect(container.querySelector('.leaflet-pane')).not.toBeNull();

    fixture.destroy();

    expect(container._leaflet_id).toBeUndefined();
    expect(container.querySelector('.leaflet-pane')).toBeNull();
  }));

  it('cancels pending init timer if destroyed before 100ms', fakeAsync(() => {
    const fixture = TestBed.createComponent(RenderMapHostComponent);
    fixture.detectChanges();

    const container = fixture.nativeElement.querySelector('[htaRenderMap]') as HTMLElement & {
      _leaflet_id?: number;
    };
    fixture.destroy();
    tick(150);

    expect(container._leaflet_id).toBeUndefined();
    expect(container.querySelector('.leaflet-pane')).toBeNull();
  }));
});
