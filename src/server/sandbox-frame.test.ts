import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { sandboxFrameDocument } from './sandbox-frame';

const directives = (policy: string): Map<string, string> =>
  new Map(policy.split('; ').map((d) => [d.slice(0, d.indexOf(' ')), d.slice(d.indexOf(' ') + 1)]));

const HOSTILE = [
  '<script>alert(1)</script>',
  '<img src="x" onerror="alert(1)">',
  '<meta http-equiv="refresh" content="0;url=https://evil.test">',
  '<form action="https://evil.test"><input name="q"></form>',
  '<img src="https://tracker.test/p.gif">',
  '<base href="https://evil.test/">',
].join('');

describe('sandboxFrameDocument', () => {
  it('starts with the charset, the referrer meta and the frame script, then the HTML unchanged', () => {
    const { body } = sandboxFrameDocument({ html: HOSTILE });
    expect(body.startsWith('<meta charset="utf-8"><meta name="referrer" content="no-referrer"><script>')).toBe(true);
    expect(body.endsWith(HOSTILE)).toBe(true);
    expect(body.split('<script>')).toHaveLength(3);
  });

  it('allows only the frame script, by its sha256', () => {
    const { body, headers } = sandboxFrameDocument({ html: HOSTILE });
    const open = body.indexOf('<script>') + '<script>'.length;
    const script = body.slice(open, body.indexOf('</' + 'script>', open));
    expect(script).toContain('nishFrame');
    const hash = `'sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}'`;
    const d = directives(headers['Content-Security-Policy']);
    expect(d.get('script-src')).toBe(hash);
    // The mail's own inline script and event handlers have no hash and no 'unsafe-inline'.
    expect(d.get('script-src')).not.toContain('unsafe');
  });

  it('sends the D-119 policy and safe headers', () => {
    const { headers } = sandboxFrameDocument({ html: '<p>hi</p>' });
    expect(headers['Content-Type']).toBe('text/html; charset=utf-8');
    expect(headers['Referrer-Policy']).toBe('no-referrer');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Cache-Control']).toBe('no-store');
    const policy = headers['Content-Security-Policy'];
    expect(policy.startsWith('sandbox allow-scripts; ')).toBe(true);
    expect(policy).not.toMatch(/allow-same-origin|allow-forms|allow-popups|allow-top-navigation/);
    const d = directives(policy);
    expect(d.get('default-src')).toBe("'none'");
    expect(d.get('style-src')).toBe("'unsafe-inline'");
    expect(d.get('img-src')).toBe('data:');
    expect(d.get('font-src')).toBe('data:');
    expect(d.get('form-action')).toBe("'none'");
    expect(d.get('base-uri')).toBe("'none'");
    expect(d.get('frame-ancestors')).toBe("'self'");
    expect(d.has('connect-src')).toBe(false);
  });

  it('adds https: for remote images and extra image sources', () => {
    const d = directives(sandboxFrameDocument({ html: '', remoteImages: true, imgSources: ['https://cdn.test'] }).headers['Content-Security-Policy']);
    expect(d.get('img-src')).toBe('data: https: https://cdn.test');
  });

  it('throws on an image source that would add a directive', () => {
    expect(() => sandboxFrameDocument({ html: '', imgSources: ['https:; script-src *'] })).toThrow('bad csp source');
  });

  it('gives the same hash every call', () => {
    const a = sandboxFrameDocument({ html: 'a' }).headers['Content-Security-Policy'];
    const b = sandboxFrameDocument({ html: 'b' }).headers['Content-Security-Policy'];
    expect(a).toBe(b);
  });
});

describe('docs demo documents', () => {
  it('carry the current frame script', async () => {
    const { readFileSync } = await import('node:fs');
    const { SANDBOX_FRAME_SCRIPT } = await import('./sandbox-frame');
    for (const name of ['letter', 'refresh']) {
      const html = readFileSync(`site/public/sandbox-frame/${name}.html`, 'utf8');
      expect(html.startsWith(sandboxFrameDocument({ html: '' }).body), `${name}.html: regenerate with sandboxFrameDocument()`).toBe(true);
      expect(html).toContain(SANDBOX_FRAME_SCRIPT);
    }
  });
});
