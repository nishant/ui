import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ListRow } from './data';

afterEach(cleanup);

describe('ListRow', () => {
  it('truncates the title by default and clamps to two lines on request', () => {
    render(
      <ul>
        <ListRow title="One" />
        <ListRow title="Two" titleLines={2} />
      </ul>,
    );
    expect(screen.getByText('One').className).toContain('truncate');
    expect(screen.getByText('Two').className).toContain('line-clamp-2');
  });
  it('lets the row shrink inside a grid', () => {
    render(<ul><ListRow title="X" /></ul>);
    expect(screen.getByText('X').closest('li')!.className).toContain('min-w-0');
  });
});

describe('ListRow iconTile and divider', () => {
  it('sets the icon in a rounded elevated tile with iconTile', () => {
    render(
      <ul>
        <ListRow title="Plain" icon={<svg data-testid="plain" />} />
        <ListRow title="Tiled" icon={<svg data-testid="tiled" />} iconTile />
      </ul>,
    );
    const plain = screen.getByTestId('plain').parentElement!;
    expect(plain.className).toContain('[&>svg]:size-5');
    expect(plain.className).not.toContain('bg-th-elevated');
    const tile = screen.getByTestId('tiled').parentElement!;
    for (const c of ['grid', 'size-7', 'shrink-0', 'place-items-center', 'rounded-md', 'bg-th-elevated', 'text-th-hi2', '[&>svg]:size-4']) {
      expect(tile.className.split(' ')).toContain(c);
    }
  });
  it('renders no tile without an icon', () => {
    const { container } = render(<ul><ListRow title="None" iconTile /></ul>);
    expect(container.querySelector('.size-7')).toBeNull();
  });
  it('draws a hairline above every row but the first with divider', () => {
    render(
      <ul>
        <ListRow title="A" divider />
        <ListRow title="B" />
      </ul>,
    );
    const a = screen.getByText('A').closest('li')!.className.split(' ');
    expect(a).toEqual(expect.arrayContaining(['min-w-0', 'border-t', 'border-th-line', 'first:border-t-0']));
    expect(screen.getByText('B').closest('li')!.className).not.toContain('border-t');
  });
});
