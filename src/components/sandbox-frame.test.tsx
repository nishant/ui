// @vitest-environment-options {"settings":{"disableIframePageLoading":true}}
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readSandboxFrameMessage, SandboxFrame } from './sandbox-frame';

// Iframe page loading is off (no network); each frame gets a stand-in window of its own.
const windows = new WeakMap<HTMLIFrameElement, object>();
beforeEach(() => {
  vi.spyOn(HTMLIFrameElement.prototype, 'contentWindow', 'get').mockImplementation(function (this: HTMLIFrameElement) {
    if (!windows.has(this)) windows.set(this, {});
    return windows.get(this) as Window;
  });
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const frame = (c: HTMLElement) => c.querySelector('iframe') as HTMLIFrameElement;
const post = (source: unknown, data: unknown) =>
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data, source: source as Window }));
  });

describe('SandboxFrame', () => {
  it('renders a sandboxed iframe with only allow-scripts', () => {
    const ref = createRef<HTMLIFrameElement>();
    const { container } = render(<SandboxFrame ref={ref} src="/body/1" title="A message" className="extra" id="f" />);
    const el = frame(container);
    expect(ref.current).toBe(el);
    expect(el.getAttribute('sandbox')).toBe('allow-scripts');
    expect(el.getAttribute('src')).toBe('/body/1');
    expect(el.getAttribute('title')).toBe('A message');
    expect(el.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(el.id).toBe('f');
    expect(el.className).toContain('extra');
    expect(el.style.height).toBe('120px');
  });

  it('cannot be given a wider sandbox', () => {
    const props = { sandbox: 'allow-scripts allow-same-origin allow-forms' } as Record<string, string>;
    const { container } = render(<SandboxFrame src="/b" title="t" {...props} />);
    expect(frame(container).getAttribute('sandbox')).toBe('allow-scripts');
  });

  it('takes the height and links from its own frame only', () => {
    const onLink = vi.fn();
    const { container } = render(<SandboxFrame src="/b" title="t" minHeight={80} onLink={onLink} />);
    const win = frame(container).contentWindow;
    post(win, { nishFrame: 1, h: 640.2 });
    expect(frame(container).style.height).toBe('641px');
    post(win, { nishFrame: 1, link: 'https://example.com/a' });
    expect(onLink).toHaveBeenCalledWith('https://example.com/a');
    // Another window, or the page itself.
    post(window, { nishFrame: 1, h: 900 });
    post({}, { nishFrame: 1, link: 'https://evil.test' });
    expect(frame(container).style.height).toBe('641px');
    expect(onLink).toHaveBeenCalledTimes(1);
  });

  it('ignores bad shapes and caps the height', () => {
    const onLink = vi.fn();
    const { container } = render(<SandboxFrame src="/b" title="t" onLink={onLink} />);
    const win = frame(container).contentWindow;
    post(win, { nishFrame: 1, h: Number.NaN });
    post(win, { nishFrame: 1, h: 300, extra: 1 });
    post(win, { nishFrame: 2, h: 300 });
    post(win, { nishFrame: 1, link: 'x'.repeat(2049) });
    post(win, 'nishFrame');
    expect(frame(container).style.height).toBe('120px');
    expect(onLink).not.toHaveBeenCalled();
    post(win, { nishFrame: 1, h: 1e9 });
    expect(frame(container).style.height).toBe('20000px');
    post(win, { nishFrame: 1, h: 10 });
    expect(frame(container).style.height).toBe('120px');
  });

  it('blanks itself on a second load and calls onBlocked once', () => {
    const onBlocked = vi.fn();
    const onLink = vi.fn();
    const { container, rerender } = render(<SandboxFrame src="/b" title="t" onBlocked={onBlocked} onLink={onLink} />);
    fireEvent.load(frame(container));
    expect(frame(container).getAttribute('src')).toBe('/b');
    post(frame(container).contentWindow, { nishFrame: 1, h: 500 });
    fireEvent.load(frame(container));
    expect(frame(container).getAttribute('src')).toBe('about:blank');
    expect(frame(container).getAttribute('data-state')).toBe('blocked');
    expect(frame(container).style.height).toBe('120px');
    expect(onBlocked).toHaveBeenCalledTimes(1);
    fireEvent.load(frame(container));
    expect(onBlocked).toHaveBeenCalledTimes(1);
    post(frame(container).contentWindow, { nishFrame: 1, link: 'https://example.com' });
    expect(onLink).not.toHaveBeenCalled();
    // A new src is a new document.
    rerender(<SandboxFrame src="/c" title="t" onBlocked={onBlocked} />);
    expect(frame(container).getAttribute('src')).toBe('/c');
    expect(frame(container).getAttribute('data-state')).toBe('live');
  });
});

describe('readSandboxFrameMessage', () => {
  it('reads the two shapes and nothing else', () => {
    expect(readSandboxFrameMessage({ nishFrame: 1, h: 10 })).toEqual({ h: 10 });
    expect(readSandboxFrameMessage({ h: 10, nishFrame: 1 })).toEqual({ h: 10 });
    expect(readSandboxFrameMessage({ nishFrame: 1, link: 'a' })).toEqual({ link: 'a' });
    expect(readSandboxFrameMessage({ nishFrame: 1, h: -1 })).toBeNull();
    expect(readSandboxFrameMessage({ nishFrame: 1, h: '10' })).toBeNull();
    expect(readSandboxFrameMessage({ nishFrame: 1, link: '' })).toBeNull();
    expect(readSandboxFrameMessage({ nishFrame: 1, link: 3 })).toBeNull();
    expect(readSandboxFrameMessage({ nishFrame: 1, h: 1, link: 'a' })).toBeNull();
    expect(readSandboxFrameMessage({ nishFrame: 1 })).toBeNull();
    expect(readSandboxFrameMessage([1, 2])).toBeNull();
    expect(readSandboxFrameMessage(null)).toBeNull();
    expect(readSandboxFrameMessage(Object.assign(Object.create({ x: 1 }) as object, { nishFrame: 1, h: 1 }))).toBeNull();
    expect(readSandboxFrameMessage({ nishFrame: 1, link: 'x'.repeat(2048) })).toEqual({ link: 'x'.repeat(2048) });
  });
});
