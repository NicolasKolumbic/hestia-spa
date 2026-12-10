import { buildSafePopupElement } from './render-map';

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
