import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { FILE_VIEWER_MAX, FileViewer, FileViewerSheet } from './file-viewer';

describe('FileViewer', () => {
  it('renders Markdown with a Rendered / Source toggle', () => {
    const { container } = render(<FileViewer name="notes.md" text={'# Title\n\nSome **bold** text.'} />);
    expect(container.querySelector('h1')!.textContent).toBe('Title');
    const source = screen.getByRole('radio', { name: 'Source' });
    fireEvent.click(source);
    expect(container.querySelector('h1')).toBeNull();
    expect(container.querySelector('pre')!.textContent).toContain('# Title');
    fireEvent.click(screen.getByRole('radio', { name: 'Rendered' }));
    expect(container.querySelector('h1')).toBeTruthy();
  });

  it('pretty-prints JSON that parses and keeps text that does not', () => {
    const { container, rerender } = render(<FileViewer name="data.json" text='{"a":1,"b":[true]}' />);
    expect(container.querySelector('pre')!.textContent).toBe('{\n  "a": 1,\n  "b": [\n    true\n  ]\n}');
    expect(container.querySelector('[data-token="attr"]')!.textContent).toBe('"a"');
    rerender(<FileViewer name="data.json" text='{"a":' />);
    expect(container.querySelector('pre')!.textContent).toBe('{"a":');
  });

  it('guesses JSON only when the name does not name the data type', () => {
    const { container } = render(<FileViewer name="rows.csv" text="1,2,3" />);
    expect(container.querySelector('[data-token]')).toBeNull();
    expect(container.querySelector('pre')!.textContent).toBe('1,2,3');
    const { container: c2 } = render(<FileViewer name="result" kind="data" text='{"a":1}' />);
    expect(c2.querySelector('[data-token="attr"]')!.textContent).toBe('"a"');
  });

  it('opens a new file rendered even after Source was picked for the last one', () => {
    const { container, rerender } = render(<FileViewer name="a.md" text="# A" />);
    fireEvent.click(screen.getByRole('radio', { name: 'Source' }));
    expect(container.querySelector('h1')).toBeNull();
    rerender(<FileViewer name="b.md" text="# B" />);
    expect(container.querySelector('h1')!.textContent).toBe('B');
  });

  it('highlights code by extension, or by the lang prop', () => {
    const { container } = render(<FileViewer name="a.py" text="def f(): pass" />);
    expect(container.querySelector('[data-token="keyword"]')!.textContent).toBe('def');
    const { container: c2 } = render(<FileViewer name="result" kind="code" lang="ts" text="const x = 1" />);
    expect(c2.querySelector('[data-token="keyword"]')!.textContent).toBe('const');
  });

  it('shows an HTML file as highlighted code, never as HTML', () => {
    const html = '<img src="https://example.com/x.png" onerror="alert(1)"><script>alert(2)</script><b>bold</b>';
    const { container } = render(<FileViewer name="page.html" text={html} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('pre')!.textContent).toBe(html);
    expect(container.querySelector('[data-token="tag"]')!.textContent).toBe('img');
  });

  it('shows text as wrapping preformatted text', () => {
    const { container } = render(<FileViewer name="log.txt" text={'line 1\nline 2'} />);
    const pre = container.querySelector('pre')!;
    expect(pre.textContent).toBe('line 1\nline 2');
    expect(pre.className).toContain('whitespace-pre-wrap');
  });

  it('shows an image from src, fitted to the width', () => {
    const { container } = render(<FileViewer name="photo.png" src="/files/photo" />);
    const img = container.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/files/photo');
    expect(img.getAttribute('alt')).toBe('photo.png');
    expect(img.className).toContain('max-w-full');
  });

  it('shows a PDF as its name, size and a Download link', () => {
    render(<FileViewer name="report.pdf" size="1.2 MB" downloadHref="/files/report" />);
    const link = screen.getByRole('link', { name: 'Download' });
    expect(link.getAttribute('href')).toBe('/files/report');
    expect(link.getAttribute('download')).toBe('report.pdf');
    expect(screen.getByText('1.2 MB')).toBeTruthy();
    expect(screen.getByText('report.pdf')).toBeTruthy();
  });

  it('shows loading, errors, empty files and a note when text is cut', () => {
    const { rerender, container } = render(<FileViewer name="a.txt" loading />);
    expect(screen.getByRole('status').textContent).toContain('Loading the file');
    rerender(<FileViewer name="a.txt" error="Could not load the file." />);
    expect(screen.getByRole('alert').textContent).toBe('Could not load the file.');
    rerender(<FileViewer name="a.txt" text="" />);
    expect(container.textContent).toContain('This file is empty.');
    rerender(<FileViewer name="a.txt" text={'x'.repeat(FILE_VIEWER_MAX + 5)} />);
    expect(container.querySelector('pre')!.textContent!.length).toBe(FILE_VIEWER_MAX);
    expect(container.textContent).toContain('Showing the first 200,000 characters.');
  });

  it('passes ref, className, rest and actions through', () => {
    const ref = createRef<HTMLDivElement>();
    render(<FileViewer ref={ref} name="a.txt" text="x" className="extra" data-x="1" actions={<button type="button">Pin</button>} />);
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.dataset.x).toBe('1');
    expect(ref.current!.dataset.kind).toBe('text');
    expect(screen.getByRole('button', { name: 'Pin' })).toBeTruthy();
  });
});

describe('FileViewerSheet', () => {
  it('opens a drawer titled with the name, with Copy and Download in the header', () => {
    const onOpenChange = vi.fn();
    render(<FileViewerSheet open onOpenChange={onOpenChange} name="notes.md" text="# Hi" downloadHref="/files/n" actions={<button type="button">Pin</button>} />);
    const dialog = screen.getByRole('dialog', { name: 'notes.md' });
    expect(dialog).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Pin' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Download' }).getAttribute('href')).toBe('/files/n');
    expect(dialog.querySelector('h1')!.textContent).toBe('Hi');
  });

  it('has no Copy for images or when copy is false, and renders nothing closed', () => {
    const { rerender } = render(<FileViewerSheet open onOpenChange={() => undefined} name="p.png" src="/p" />);
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
    rerender(<FileViewerSheet open onOpenChange={() => undefined} name="a.txt" text="x" copy={false} />);
    expect(screen.queryByRole('button', { name: 'Copy' })).toBeNull();
    rerender(<FileViewerSheet open={false} onOpenChange={() => undefined} name="a.txt" text="x" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
