import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Markdown, markdownCodeFile, markdownPlainText, parseMarkdown } from './markdown';

describe('markdownCodeFile', () => {
  it('reads title, path and file keys, quoted or bare', () => {
    expect(markdownCodeFile('ts title="a.ts"')).toBe('a.ts');
    expect(markdownCodeFile("ts title='src/a b.ts'")).toBe('src/a b.ts');
    expect(markdownCodeFile('ts title=a.ts')).toBe('a.ts');
    expect(markdownCodeFile('md path=x')).toBe('x');
    expect(markdownCodeFile('py file=run.py {1,3}')).toBe('run.py');
  });

  it('takes a bare file name with an extension as the whole info string', () => {
    expect(markdownCodeFile('notes.md')).toBe('notes.md');
    expect(markdownCodeFile('src/a.ts')).toBe('src/a.ts');
  });

  it('is null for a language, a language with options, and odd strings', () => {
    expect(markdownCodeFile('ts')).toBeNull();
    expect(markdownCodeFile('js {1,3}')).toBeNull();
    expect(markdownCodeFile('')).toBeNull();
    expect(markdownCodeFile('v1.2')).toBeNull();
    expect(markdownCodeFile('a.toolongextension')).toBeNull();
    expect(markdownCodeFile('title=""')).toBeNull();
  });
});

describe('code block info', () => {
  it('keeps the whole info string on fenced code and an empty one on indented code', () => {
    const doc = parseMarkdown('```ts title="a.ts"\nconst a = 1;\n```\n\n    indented');
    expect(doc.plain).toBe(false);
    if (doc.plain) return;
    expect(doc.blocks[0]).toEqual({ type: 'code', lang: 'ts', info: 'ts title="a.ts"', text: 'const a = 1;' });
    expect(doc.blocks[1]).toEqual({ type: 'code', lang: '', info: '', text: 'indented' });
  });
});

describe('markdownPlainText', () => {
  it('reads blocks as text, links as their text and code blocks as a short phrase', () => {
    const text = markdownPlainText('# Title\n\nSee [the docs](https://example.com) and `x`.\n\n```ts\nconst a = 1;\n```\n\n- one\n- two\n\n> quoted\n\n| a | b |\n| - | - |\n| 1 | 2 |');
    expect(text).toBe('Title\nSee the docs and x.\nCode block.\none\ntwo\nquoted\na, b\n1, 2');
  });

  it('takes its own code block phrase and caps the length', () => {
    expect(markdownPlainText('```\nx\n```', { codeBlock: 'Code.' })).toBe('Code.');
    expect(markdownPlainText('word '.repeat(10_000)).length).toBeLessThanOrEqual(20_000);
  });
});

describe('Markdown code blocks', () => {
  it('highlights code with role classes and scrolls inside the block', () => {
    const { container } = render(<Markdown source={'```ts\nconst a = "x";\n```'} />);
    const pre = container.querySelector('pre')!;
    expect(pre.className).toContain('overflow-x-auto');
    expect(pre.className).toContain('max-h-[28rem]');
    expect(pre.className).toContain('overflow-y-auto');
    expect(container.querySelector('[data-token="keyword"]')!.textContent).toBe('const');
    expect(container.querySelector('[data-token="string"]')!.className).toBe('text-th-ok');
  });

  it('shows the file name from the info string in the header', () => {
    const { container } = render(<Markdown source={'```ts title="src/a.ts"\nconst a = 1;\n```'} />);
    const block = container.querySelector('[data-file="src/a.ts"]')!;
    expect(block.textContent).toContain('src/a.ts');
  });

  it('renderCode replaces a block when it returns a node and keeps it on undefined', () => {
    const renderCode = vi.fn((b: { file: string | null; text: string }) => (b.file ? <button type="button">{`Open ${b.file}`}</button> : undefined));
    const { container, getByRole } = render(<Markdown source={'```md path=notes.md\n# Hi\n```\n\n```js {1,3}\nx()\n```'} renderCode={renderCode} />);
    expect(getByRole('button', { name: 'Open notes.md' })).toBeTruthy();
    expect(container.querySelectorAll('pre')).toHaveLength(1);
    expect(renderCode).toHaveBeenCalledWith({ lang: 'md', info: 'md path=notes.md', text: '# Hi', file: 'notes.md' });
    expect(renderCode).toHaveBeenCalledWith({ lang: 'js', info: 'js {1,3}', text: 'x()', file: null });
  });

  it('keeps raw HTML in code as text', () => {
    const { container } = render(<Markdown source={'```html\n<img src="https://example.com/x.png" onerror="alert(1)">\n```'} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('pre')!.textContent).toContain('<img src=');
  });
});
