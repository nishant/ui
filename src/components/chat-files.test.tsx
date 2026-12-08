import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ChatFileTile, fileExtLabel, fileKindOf, fileLangOf } from './chat-files';
import { NishProvider } from './provider';

describe('fileKindOf', () => {
  it('picks the kind from the extension', () => {
    expect(fileKindOf('notes.md')).toBe('markdown');
    expect(fileKindOf('src/a.TS')).toBe('code');
    expect(fileKindOf('page.html')).toBe('code');
    expect(fileKindOf('data.json')).toBe('data');
    expect(fileKindOf('rows.csv')).toBe('data');
    expect(fileKindOf('log.txt')).toBe('text');
    expect(fileKindOf('photo.JPG')).toBe('image');
    expect(fileKindOf('report.pdf')).toBe('pdf');
    expect(fileKindOf('archive.zip')).toBe('other');
    expect(fileKindOf('Dockerfile')).toBe('code');
    expect(fileKindOf('')).toBe('other');
  });

  it('lets the MIME type decide for images, PDFs, Markdown, JSON and plain text', () => {
    expect(fileKindOf('upload', 'image/png')).toBe('image');
    expect(fileKindOf('upload', 'application/pdf')).toBe('pdf');
    expect(fileKindOf('upload', 'text/markdown; charset=utf-8')).toBe('markdown');
    expect(fileKindOf('upload', 'application/json')).toBe('data');
    expect(fileKindOf('upload', 'text/plain')).toBe('text');
    expect(fileKindOf('a.ts', 'text/plain')).toBe('code');
    expect(fileKindOf('blob', 'application/octet-stream')).toBe('other');
  });

  it('maps names to highlighter languages and short labels', () => {
    expect(fileLangOf('a.ts')).toBe('ts');
    expect(fileLangOf('run.sh')).toBe('bash');
    expect(fileLangOf('x.yml')).toBe('yaml');
    expect(fileLangOf('page.html')).toBe('html');
    expect(fileLangOf('a.zip')).toBe('');
    expect(fileExtLabel('notes.md')).toBe('MD');
    expect(fileExtLabel('archive.tar.gz')).toBe('GZ');
    expect(fileExtLabel('Makefile')).toBe('');
  });
});

describe('ChatFileTile', () => {
  it('is a button with onOpen, with the name, the meta line and the full name in title', () => {
    const onOpen = vi.fn();
    const ref = createRef<HTMLDivElement>();
    render(<ChatFileTile ref={ref} name="notes.md" size="3 KB" onOpen={onOpen} className="extra" data-x="1" />);
    const button = screen.getByRole('button', { name: 'Open notes.md' });
    fireEvent.click(button);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(ref.current!.dataset.kind).toBe('markdown');
    expect(ref.current!.className).toContain('extra');
    expect(ref.current!.className).toContain('max-w-[min(18rem,100%)]');
    expect(ref.current!.dataset.x).toBe('1');
    expect(ref.current!.textContent).toContain('MD · 3 KB');
    expect(screen.getByTitle('notes.md')).toBeTruthy();
    expect(button.className).toContain('min-h-11');
  });

  it('is a link with href and static without either', () => {
    const { container, rerender } = render(<ChatFileTile name="report.pdf" href="/files/1" />);
    expect(screen.getByRole('link', { name: 'Open report.pdf' }).getAttribute('href')).toBe('/files/1');
    rerender(<ChatFileTile name="report.pdf" />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.textContent).toContain('PDF');
  });

  it('uses the kind label when there is no short extension, and the kind prop wins', () => {
    const { container } = render(<ChatFileTile name="builds.list" kind="data" size="2 KB" />);
    expect(container.textContent).toContain('LIST · 2 KB');
    const { container: c2 } = render(<ChatFileTile name="tool result" kind="data" />);
    expect(c2.textContent).toContain('Data');
  });

  it('has a separate remove button, a spinner while busy and an error line', () => {
    const onRemove = vi.fn();
    const onOpen = vi.fn();
    const { container } = render(<ChatFileTile name="a.ts" onOpen={onOpen} onRemove={onRemove} busy error="Upload failed" />);
    const remove = screen.getByRole('button', { name: 'Remove a.ts' });
    expect(remove.className).toContain('pointer-coarse:w-11');
    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toBe('Upload failed');
    expect(container.querySelector('.animate-spin')).toBeTruthy();
    expect((container.firstElementChild as HTMLElement).dataset.state).toBe('error');
  });

  it('shows a thumbnail in place of the icon', () => {
    const { container } = render(<ChatFileTile name="photo.jpg" thumbnail={<img src="blob:x" alt="" />} />);
    expect(container.querySelector('img')!.getAttribute('src')).toBe('blob:x');
  });

  it('takes strings from the provider and a label prop', () => {
    render(
      <NishProvider strings={{ chatFileOpen: (n) => `Ouvrir ${n}`, chatFileKind: () => 'Fichier' }}>
        <ChatFileTile name="x" onOpen={() => undefined} />
        <ChatFileTile name="y" onOpen={() => undefined} label="See y" />
      </NishProvider>,
    );
    expect(screen.getByRole('button', { name: 'Ouvrir x' }).textContent).toContain('Fichier');
    expect(screen.getByRole('button', { name: 'See y' })).toBeTruthy();
  });
});
