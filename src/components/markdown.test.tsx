import { render } from '@testing-library/react';
import { createRef } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MARKDOWN_MAX, Markdown, markdownHref, markdownTextShowsHost, parseInline, parseMarkdown } from './markdown';
import { NishProvider } from './provider';

const md = (source: string, props: Partial<Parameters<typeof Markdown>[0]> = {}) => render(<Markdown source={source} {...props} />).container.firstElementChild as HTMLElement;

describe('markdownHref', () => {
  it('keeps absolute http, https and mailto URLs only', () => {
    expect(markdownHref('https://example.com/a?b=1')).toBe('https://example.com/a?b=1');
    expect(markdownHref('http://example.com')).toBe('http://example.com');
    expect(markdownHref('mailto:someone@example.com')).toBe('mailto:someone@example.com');
    expect(markdownHref('  https://example.com  ')).toBe('https://example.com');
  });

  it('refuses scripts, data, files, relative paths and broken URLs', () => {
    expect(markdownHref('javascript:alert(1)')).toBeNull();
    expect(markdownHref('JaVaScRiPt:alert(1)')).toBeNull();
    expect(markdownHref('java\tscript:alert(1)')).toBeNull();
    expect(markdownHref('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(markdownHref('vbscript:x')).toBeNull();
    expect(markdownHref('file:///etc/passwd')).toBeNull();
    expect(markdownHref('/relative/path')).toBeNull();
    expect(markdownHref('#top')).toBeNull();
    expect(markdownHref('https://')).toBeNull();
    expect(markdownHref('mailto:')).toBeNull();
    expect(markdownHref('')).toBeNull();
  });

  it('tells when link text already shows the host', () => {
    expect(markdownTextShowsHost('example.com', 'example.com')).toBe(true);
    expect(markdownTextShowsHost('https://www.example.com/page', 'www.example.com')).toBe(true);
    expect(markdownTextShowsHost('the build log', 'ci.example.com')).toBe(false);
    expect(markdownTextShowsHost('example.com.evil.test', 'example.com')).toBe(false);
  });
});

describe('Markdown safety', () => {
  it('renders <script> and <img onerror> as text, never as elements', () => {
    const root = md('Hello <script>alert(1)</script>\n\n<img src=x onerror="alert(1)">');
    expect(root.querySelector('script')).toBeNull();
    expect(root.querySelector('img')).toBeNull();
    expect(root.textContent).toContain('<script>alert(1)</script>');
    expect(root.textContent).toContain('<img src=x onerror="alert(1)">');
  });

  it('renders javascript: links as their text', () => {
    const root = md('[click me](javascript:alert(1)) and <javascript:alert(2)>');
    expect(root.querySelector('a')).toBeNull();
    expect(root.textContent).toContain('click me');
  });

  it('never makes an image request: an image is a link named "Image: alt"', () => {
    const root = md('![A chart of builds](https://cdn.example.com/chart.png)\n\n![Local](/x.png)');
    expect(root.querySelector('img')).toBeNull();
    const link = root.querySelector('a')!;
    expect(link.textContent).toBe('Image: A chart of builds');
    expect(link.getAttribute('href')).toBe('https://cdn.example.com/chart.png');
    expect(root.textContent).toContain('Image: Local');
    expect(root.querySelectorAll('a')).toHaveLength(1);
  });

  it('gives external links rel, the target and a muted host when the text does not show it', () => {
    const root = md('See [the build log](https://ci.example.com/runs/1) or https://example.com/docs.');
    const [a, b] = Array.from(root.querySelectorAll('a'));
    expect(a!.getAttribute('rel')).toBe('noopener noreferrer nofollow');
    expect(a!.getAttribute('target')).toBe('_blank');
    expect(a!.nextElementSibling?.textContent).toBe(' (ci.example.com)');
    expect(b!.getAttribute('href')).toBe('https://example.com/docs');
    expect(b!.nextElementSibling).toBeNull();
    expect(root.textContent?.endsWith('docs.')).toBe(true);
  });

  it('opens links in the same tab with linkTarget="_self"; mailto gets no target or host', () => {
    const root = md('[docs](https://example.com) <someone@example.com>', { linkTarget: '_self' });
    const [a, mail] = Array.from(root.querySelectorAll('a'));
    expect(a!.getAttribute('target')).toBe('_self');
    expect(mail!.getAttribute('href')).toBe('mailto:someone@example.com');
    expect(mail!.hasAttribute('target')).toBe(false);
  });

  it('renders input over 200,000 characters as preformatted text', () => {
    const big = '# Title\n' + 'x'.repeat(300_000);
    expect(big.length).toBeGreaterThan(MARKDOWN_MAX);
    const root = md(big);
    expect(root.querySelector('h1')).toBeNull();
    const pre = root.querySelector('pre')!;
    expect(pre.textContent).toBe(big);
  });

  it('stays fast on pathological input', () => {
    const t = performance.now();
    parseMarkdown('*a '.repeat(20_000) + '\n\n' + '['.repeat(20_000) + '\n\n' + '[a](' .repeat(5_000) + '\n\n' + '_'.repeat(20_000));
    parseMarkdown('> '.repeat(5_000) + 'deep\n' + Array.from({ length: 200 }, (_, i) => ' '.repeat(i * 2) + '- item').join('\n'));
    expect(performance.now() - t).toBeLessThan(3_000);
  });
});

describe('Markdown blocks', () => {
  it('renders headings, paragraphs, quotes, rules and emphasis', () => {
    const root = md('# One\n## Two\n###### Six ##\n\nSome **bold**, *italic*, _also_, ~~gone~~ and `code`.\n\n> quoted\n> text\n\n---');
    expect(root.querySelector('h1')!.textContent).toBe('One');
    expect(root.querySelector('h2')!.textContent).toBe('Two');
    expect(root.querySelector('h6')!.textContent).toBe('Six');
    expect(root.querySelector('strong')!.textContent).toBe('bold');
    expect(Array.from(root.querySelectorAll('em')).map((e) => e.textContent)).toEqual(['italic', 'also']);
    expect(root.querySelector('del')!.textContent).toBe('gone');
    expect(root.querySelector('p code')!.textContent).toBe('code');
    expect(root.querySelector('blockquote')!.textContent).toContain('quoted\ntext');
    expect(root.querySelector('hr')).not.toBeNull();
    expect(root.className).toContain('nish-prose');
  });

  it('renders nested bullet, numbered and task lists', () => {
    const root = md('- one\n  - nested a\n  - nested b\n    1. deep\n- two\n\n3. three\n4. four\n\n- [x] done\n- [ ] todo');
    const top = root.querySelector('ul')!;
    expect(top.children).toHaveLength(2);
    expect(top.querySelector('li > ul')!.children).toHaveLength(2);
    expect(top.querySelector('li > ul ol')!.textContent).toBe('deep');
    const ol = root.querySelector(':scope > ol')!;
    expect(ol.getAttribute('start')).toBe('3');
    const boxes = root.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(boxes).toHaveLength(2);
    expect(boxes[0]!.checked).toBe(true);
    expect(boxes[0]!.disabled).toBe(true);
    expect(boxes[1]!.checked).toBe(false);
    expect(boxes[1]!.getAttribute('aria-label')).toBe('todo');
  });

  it('renders a GFM table with alignment and inline code', () => {
    const root = md('| Name | Count |\n| :--- | ---: |\n| `build.log` | 3 |\n| a \\| b | **4** |');
    expect(root.querySelector('[data-nish-table-wrap] table')).not.toBeNull();
    expect(Array.from(root.querySelectorAll('th')).map((t) => t.textContent)).toEqual(['Name', 'Count']);
    expect(root.querySelector('td code')!.textContent).toBe('build.log');
    expect(root.querySelectorAll('tbody tr')[1]!.firstElementChild!.textContent).toBe('a | b');
    expect((root.querySelectorAll('th')[1] as HTMLElement).style.textAlign).toBe('right');
  });

  it('renders fenced code with a language label and a copy button, and indented code', () => {
    const root = md('```ts\nconst a = 1 < 2;\n```\n\nText\n\n    indented();');
    const blocks = root.querySelectorAll('pre code');
    expect(blocks[0]!.textContent).toBe('const a = 1 < 2;');
    expect(root.querySelector('[data-lang="ts"]')!.textContent).toContain('ts');
    expect(root.querySelector('button')).not.toBeNull();
    expect(blocks[1]!.textContent).toBe('indented();');
  });

  it('renders an unclosed fence while streaming as code, without throwing', () => {
    const root = md('Here it is:\n\n```js\nconsole.log("hi")');
    expect(root.querySelector('pre code')!.textContent).toBe('console.log("hi")');
    expect(root.querySelector('p')!.textContent).toBe('Here it is:');
  });

  it('renders unclosed emphasis, code spans and links at the end as text', () => {
    for (const s of ['Some **bold', 'an *open', 'a `tick', 'a [link](https://exa', '~~gone', '![alt](', '| a |\n| -']) {
      expect(() => md(s), s).not.toThrow();
    }
    expect(md('Some **bold').textContent).toBe('Some **bold');
    // The bracket stays text; the URL part is a bare autolink once it parses.
    expect(md('a [link](https://exa').textContent).toContain('[link](');
  });

  it('keeps hard breaks and backslash escapes', () => {
    const root = md('line one  \nline two\\\nthree \\*not em\\*');
    expect(root.querySelectorAll('br')).toHaveLength(2);
    expect(root.querySelector('em')).toBeNull();
    expect(root.textContent).toContain('*not em*');
  });

  it('parses inline nodes directly', () => {
    expect(parseInline('***both***')).toEqual([{ type: 'strong', children: [{ type: 'em', children: [{ type: 'text', text: 'both' }] }] }]);
    expect(parseInline('snake_case_name')).toEqual([{ type: 'text', text: 'snake_case_name' }]);
  });
});

describe('Markdown resolveHref', () => {
  const note = (u: string) => (u.startsWith('note:') ? '#/notes/' + u.slice(5) : null);

  it('renders a refused URL as its text without the option (unchanged)', () => {
    const root = md('See [the plan](note:plan) and <note:x>.');
    expect(root.querySelector('a')).toBeNull();
    expect(root.textContent).toContain('the plan');
  });

  it('makes a #/ result a same-tab link with no rel, target or host', () => {
    const root = md('See [the plan](note:plan) and <note:abc>.', { resolveHref: note });
    const [a, b] = Array.from(root.querySelectorAll('a'));
    expect(a!.getAttribute('href')).toBe('#/notes/plan');
    expect(a!.textContent).toBe('the plan');
    expect(a!.hasAttribute('rel')).toBe(false);
    expect(a!.hasAttribute('target')).toBe(false);
    expect(root.querySelector('span')).toBeNull();
    expect(b!.getAttribute('href')).toBe('#/notes/abc');
    expect(root.textContent).not.toContain('(');
  });

  it('renders the link as text when the result is not #/..., has whitespace or control characters, or is javascript:', () => {
    for (const out of ['/notes/a', 'https://example.com', '#/notes/a b', '#/a\tb', '#/a\u0000', 'javascript:alert(1)', '#notes', null]) {
      const root = md('[x](note:a)', { resolveHref: () => out });
      expect(root.querySelector('a'), String(out)).toBeNull();
      expect(root.textContent).toBe('x');
    }
    expect(md('[x](note:a)', { resolveHref: () => { throw new Error('no'); } }).querySelector('a')).toBeNull();
  });

  it('is only called for refused URLs: http links are unchanged', () => {
    const seen: string[] = [];
    const root = md('[docs](https://example.com/a) and [n](note:z)', { resolveHref: (u) => (seen.push(u), '#/x') });
    expect(seen).toEqual(['note:z']);
    const a = root.querySelector('a')!;
    expect(a.getAttribute('rel')).toBe('noopener noreferrer nofollow');
    expect(a.getAttribute('target')).toBe('_blank');
  });

  it('is ignored by images', () => {
    const resolveHref = () => '#/x';
    expect(parseMarkdown('![Local](note:a)', { resolveHref })).toEqual({
      plain: false,
      blocks: [{ type: 'paragraph', children: [{ type: 'image', href: null, alt: 'Local' }] }],
    });
    const root = md('![Local](note:a)', { resolveHref });
    expect(root.querySelector('a')).toBeNull();
    expect(root.textContent).toBe('Image: Local');
  });
});

describe('Markdown contract', () => {
  it('forwards ref, merges className and passes the rest through', () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(<Markdown ref={ref} source="Hi" className="extra" id="m" data-x="1" aria-label="Reply" />);
    const root = container.firstElementChild as HTMLDivElement;
    expect(ref.current).toBe(root);
    expect(root.className).toContain('nish-prose');
    expect(root.className).toContain('extra');
    expect(root.id).toBe('m');
    expect(root.dataset.x).toBe('1');
    expect(root.getAttribute('aria-label')).toBe('Reply');
  });

  it('takes strings from a provider', () => {
    const { container } = render(
      <NishProvider strings={{ markdownImage: (alt) => `Bild: ${alt}`, markdownCode: 'Kode' }}>
        <Markdown source={'![Graph](https://example.com/g.png)\n\n```\nx\n```'} />
      </NishProvider>,
    );
    expect(container.textContent).toContain('Bild: Graph');
    expect(container.textContent).toContain('Kode');
  });

  it('renders on the server', () => {
    const html = renderToString(<Markdown source={'# Hi\n\n- a\n- b\n\n```\ncode\n```'} />);
    expect(html).toContain('<h1>Hi</h1>');
    expect(html).toContain('nish-prose');
  });
});
