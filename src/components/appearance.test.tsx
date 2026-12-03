import { useState } from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppearanceFields } from './appearance';
import { DEFAULT_APPEARANCE, type AppearancePrefs } from '../appearance';

const group = (name: string) => screen.getByRole('radiogroup', { name });
const radio = (groupName: string, name: string | RegExp) => within(group(groupName)).getByRole('radio', { name });

function setup(value: AppearancePrefs = DEFAULT_APPEARANCE, disabled = false) {
  const onChange = vi.fn();
  render(<AppearanceFields value={value} onChange={onChange} disabled={disabled} />);
  return onChange;
}

function Controlled({ spy }: { spy: (next: AppearancePrefs) => void }) {
  const [v, setV] = useState(DEFAULT_APPEARANCE);
  return (
    <AppearanceFields
      value={v}
      onChange={(next) => {
        spy(next);
        setV(next);
      }}
    />
  );
}

describe('AppearanceFields', () => {
  it('renders every control with the default copy and marks the chosen options', () => {
    setup();
    expect(screen.getByText('Accent color')).toBeTruthy();
    expect(screen.getByText('Buttons, links, selection and the first chart series.')).toBeTruthy();
    expect(screen.getByText('Compact fits more on each screen.')).toBeTruthy();
    expect(screen.getByText('Numbers line up in tables and headline figures.')).toBeTruthy();
    expect(within(group('Accent color')).getAllByRole('radio')).toHaveLength(8);
    expect(within(group('Font')).getAllByRole('radio')).toHaveLength(7);
    expect(radio('Accent color', /Theme default/).getAttribute('aria-checked')).toBe('true');
    expect(radio('Font', /Inter/).getAttribute('aria-checked')).toBe('true');
    expect(radio('Text size', 'Default').getAttribute('aria-checked')).toBe('true');
    expect(radio('Density', 'Compact').getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('switch', { name: 'Monospace numbers' }).getAttribute('aria-checked')).toBe('false');
  });

  it('draws swatches and font samples through the generated classes, chosen with the accent tint', () => {
    setup({ ...DEFAULT_APPEARANCE, accent: 'teal', font: 'serif' });
    const teal = radio('Accent color', /Teal/);
    expect(teal.querySelector('.nish-accent-swatch')?.getAttribute('data-accent')).toBe('teal');
    expect(teal.className).toContain('border-th-accent');
    expect(teal.className).toContain('bg-th-accent-soft');
    expect(teal.className).toContain('min-h-11');
    expect(teal.querySelector('svg')).toBeTruthy();
    expect(radio('Accent color', /Indigo/).querySelector('svg')).toBeNull();
    const serif = radio('Font', /Source Serif/);
    const sample = serif.querySelector('.nish-font-sample');
    expect(sample?.getAttribute('data-font')).toBe('serif');
    expect(sample?.textContent).toBe('Aa 0123 $1,950.00');
  });

  it('loads a font sample only once its option is chosen, hovered or focused', () => {
    setup();
    const sample = (name: RegExp) => radio('Font', name).querySelector('.nish-font-sample');
    expect(sample(/Inter/)?.getAttribute('data-font')).toBe('inter');
    expect(sample(/Geist/)?.hasAttribute('data-font')).toBe(false);
    expect(sample(/JetBrains Mono/)?.hasAttribute('data-font')).toBe(false);

    fireEvent.pointerEnter(radio('Font', /Geist/));
    expect(sample(/Geist/)?.getAttribute('data-font')).toBe('geist');
    fireEvent.pointerLeave(radio('Font', /Geist/));
    expect(sample(/Geist/)?.getAttribute('data-font')).toBe('geist');
    expect(sample(/JetBrains Mono/)?.hasAttribute('data-font')).toBe(false);

    fireEvent.focus(radio('Font', /JetBrains Mono/));
    expect(sample(/JetBrains Mono/)?.getAttribute('data-font')).toBe('mono');
    expect(sample(/Source Serif/)?.hasAttribute('data-font')).toBe(false);
  });

  it('calls onChange with the full next object for each control', () => {
    const onChange = setup();
    fireEvent.click(radio('Accent color', /Rose/));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, accent: 'rose' });
    fireEvent.click(radio('Font', /JetBrains Mono/));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, font: 'mono' });
    fireEvent.click(radio('Text size', 'Large'));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, textSize: 'lg' });
    fireEvent.click(radio('Density', 'Comfortable'));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, density: 'comfortable' });
    fireEvent.click(screen.getByRole('switch', { name: 'Monospace numbers' }));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, monoNumbers: true });
    expect(onChange).toHaveBeenCalledTimes(5);
  });

  it('does not call onChange when the chosen option is clicked again', () => {
    const onChange = setup();
    fireEvent.click(radio('Accent color', /Theme default/));
    fireEvent.click(radio('Font', /Inter/));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps one Tab stop per radiogroup, on the chosen option', () => {
    setup({ ...DEFAULT_APPEARANCE, accent: 'sky' });
    const stops = within(group('Accent color'))
      .getAllByRole('radio')
      .filter((b) => b.tabIndex === 0);
    expect(stops).toEqual([radio('Accent color', /Sky/)]);
  });

  it('moves the choice and the focus with arrow keys, Home and End, wrapping at the ends', () => {
    const spy = vi.fn();
    render(<Controlled spy={spy} />);
    const first = radio('Accent color', /Theme default/);
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(spy).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, accent: 'indigo' });
    expect(document.activeElement).toBe(radio('Accent color', /Indigo/));
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(spy).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, accent: 'violet' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(spy).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, accent: 'theme' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowLeft' });
    expect(spy).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, accent: 'violet' });
    fireEvent.keyDown(document.activeElement!, { key: 'Home' });
    expect(spy).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, accent: 'theme' });

    const inter = radio('Font', /Inter/);
    inter.focus();
    fireEvent.keyDown(inter, { key: 'ArrowUp' });
    expect(spy).toHaveBeenLastCalledWith({ ...DEFAULT_APPEARANCE, font: 'system' });
    expect(document.activeElement).toBe(radio('Font', /System/));
    expect(radio('Font', /System/).tabIndex).toBe(0);
  });

  it('ignores other keys', () => {
    const onChange = setup();
    const first = radio('Accent color', /Theme default/);
    fireEvent.keyDown(first, { key: 'a' });
    fireEvent.keyDown(first, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('disabled disables every control and ignores keys', () => {
    const onChange = setup(DEFAULT_APPEARANCE, true);
    for (const name of ['Accent color', 'Font', 'Text size', 'Density']) {
      for (const r of within(group(name)).getAllByRole('radio')) expect((r as HTMLButtonElement).disabled, name).toBe(true);
    }
    expect((screen.getByRole('switch', { name: 'Monospace numbers' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(radio('Accent color', /Rose/));
    fireEvent.keyDown(radio('Font', /Inter/), { key: 'ArrowRight' });
    fireEvent.click(screen.getByRole('switch', { name: 'Monospace numbers' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('passes ref, className and other props to the root', () => {
    const ref = { current: null as HTMLDivElement | null };
    render(<AppearanceFields ref={ref} value={DEFAULT_APPEARANCE} onChange={() => {}} className="extra" data-testid="root" />);
    const root = screen.getByTestId('root');
    expect(ref.current).toBe(root);
    expect(root.className).toContain('extra');
  });
});
