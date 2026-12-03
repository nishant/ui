'use client';
import { useRef, useState, type ComponentPropsWithoutRef, type KeyboardEvent, type ReactNode, type Ref } from 'react';
import { cn } from '../cn';
import { APPEARANCE } from '../tokens.mjs';
import type { AccentId, AppearancePrefs, DensityId, FontId, TextSizeId } from '../appearance';
import { isRtl } from './client';
import { Switch } from './forms';
import { CheckIcon } from './icons';
import { useStrings } from './provider';
import { Segmented } from './segmented';
import { SettingRow } from './settings';
import { APPEARANCE_STRINGS } from './strings';

export interface AppearanceFieldsProps extends Omit<ComponentPropsWithoutRef<'div'>, 'onChange'> {
  /** The current choices (normalize stored data with `normalizeAppearance` first). */
  value: AppearancePrefs;
  /** Called with the whole next object whenever one control changes. Persist it, then `applyAppearance(next)`. */
  onChange(next: AppearancePrefs): void;
  /** Disables every control (while saving, or when the choice is managed elsewhere). */
  disabled?: boolean;
  /** The root element. */
  ref?: Ref<HTMLDivElement>;
}

const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];
const ACCENT_IDS = keys(APPEARANCE.accents);
const FONT_IDS = keys(APPEARANCE.fonts);
const TEXT_OPTIONS = keys(APPEARANCE.textSizes).map((id) => ({ value: id, label: APPEARANCE.textSizes[id].label }));
const DENSITY_OPTIONS = keys(APPEARANCE.densities).map((id) => ({ value: id, label: APPEARANCE.densities[id].label }));

// A chosen option is an accent tint, which forced-colors mode removes: it gets Highlight.
const OPTION_BASE =
  'rounded-lg border text-start transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60';
const OPTION_OFF = 'border-th-line bg-th-surface text-th-hi hover:bg-th-elevated disabled:hover:bg-th-surface';
const OPTION_ON =
  'border-th-accent bg-th-accent-soft text-th-hi forced-colors:border-[color:Highlight] forced-colors:outline forced-colors:outline-2 forced-colors:outline-[color:Highlight]';

interface RadioCardsProps<T extends string> {
  label: string;
  describedBy?: string;
  ids: readonly T[];
  value: T;
  disabled: boolean;
  onPick(id: T): void;
  className: string;
  optionClass: string;
  renderOption(id: T, on: boolean): ReactNode;
  /** Called when the pointer enters an option or it takes focus. */
  onPreview?(id: T): void;
}

/** A radiogroup of buttons with one Tab stop (the chosen one) and arrow keys, Home and End, like ChipFilter. */
function RadioCards<T extends string>({ label, describedBy, ids, value, disabled, onPick, className, optionClass, renderOption, onPreview }: RadioCardsProps<T>) {
  const groupRef = useRef<HTMLDivElement | null>(null);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = ids.indexOf(value);
  const tabStop = selected >= 0 ? selected : 0;
  const pick = (i: number) => {
    const id = ids[i];
    if (id === undefined || disabled) return;
    onPick(id);
    refs.current[i]?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled || !ids.length) return;
    const rtl = isRtl(groupRef.current);
    const from = refs.current.findIndex((el) => el === document.activeElement);
    const at = from >= 0 ? from : tabStop;
    const last = ids.length - 1;
    let to = -1;
    if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === 'ArrowDown') to = at >= last ? 0 : at + 1;
    else if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft') || e.key === 'ArrowUp') to = at <= 0 ? last : at - 1;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = last;
    if (to < 0) return;
    e.preventDefault();
    pick(to);
  };
  return (
    <div ref={groupRef} role="radiogroup" aria-label={label} aria-describedby={describedBy} aria-disabled={disabled || undefined} onKeyDown={onKeyDown} className={className}>
      {ids.map((id, i) => {
        const on = i === selected;
        return (
          <button
            key={id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            data-state={on ? 'checked' : 'unchecked'}
            data-value={id}
            tabIndex={i === tabStop ? 0 : -1}
            disabled={disabled}
            onClick={() => pick(i)}
            onPointerEnter={onPreview ? () => onPreview(id) : undefined}
            onFocus={onPreview ? () => onPreview(id) : undefined}
            className={cn(OPTION_BASE, on ? OPTION_ON : OPTION_OFF, optionClass)}
          >
            {renderOption(id, on)}
          </button>
        );
      })}
    </div>
  );
}

/** The appearance pickers for a settings page: accent preset, font, text size, density and monospace numbers.
 *  Controlled: it renders `value` and reports the whole next object through `onChange`. Pair it with
 *  `applyAppearance`; the extra fonts need `@nish/ui/fonts-extra.css`. */
export function AppearanceFields({ value, onChange, disabled = false, ref, className, ...rest }: AppearanceFieldsProps) {
  const t = useStrings(APPEARANCE_STRINGS);
  // A sample takes its font only once it is chosen, hovered or focused, so opening the picker does not
  // download every extra face (a browser fetches a face only when an element uses it). Kept once seen,
  // so a sample never flips back to the default font.
  const [previewed, setPreviewed] = useState<ReadonlySet<FontId>>(() => new Set());
  const preview = (id: FontId) => setPreviewed((prev) => (prev.has(id) ? prev : new Set(prev).add(id)));
  const set = <K extends keyof AppearancePrefs>(key: K, next: AppearancePrefs[K]) => {
    if (value[key] !== next) onChange({ ...value, [key]: next });
  };
  return (
    <div {...rest} ref={ref} className={cn('flex flex-col divide-y divide-th-line', className)}>
      <SettingRow stacked label={t.appearanceAccent} description={t.appearanceAccentHint}>
        <RadioCards<AccentId>
          label={t.appearanceAccent}
          ids={ACCENT_IDS}
          value={value.accent}
          disabled={disabled}
          onPick={(id) => set('accent', id)}
          className="flex flex-wrap gap-2"
          optionClass="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-medium"
          renderOption={(id, on) => (
            <>
              <span aria-hidden="true" data-accent={id} className="nish-accent-swatch size-5 shrink-0 rounded-full border border-th-line-strong" />
              {APPEARANCE.accents[id].label}
              {on ? <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-th-accent" /> : null}
            </>
          )}
        />
      </SettingRow>
      <SettingRow stacked label={t.appearanceFont}>
        <RadioCards<FontId>
          label={t.appearanceFont}
          ids={FONT_IDS}
          value={value.font}
          disabled={disabled}
          onPick={(id) => set('font', id)}
          onPreview={preview}
          className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4"
          optionClass="flex min-h-11 min-w-0 flex-col gap-1 px-3 py-2.5"
          renderOption={(id, on) => (
            <>
              <span className="flex items-center justify-between gap-2 text-xs font-medium text-th-hi2">
                <span className="truncate">{APPEARANCE.fonts[id].label}</span>
                {on ? <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-th-accent" /> : null}
              </span>
              <span aria-hidden="true" data-font={on || previewed.has(id) ? id : undefined} className="nish-font-sample truncate text-base text-th-hi">
                {t.appearanceFontSample}
              </span>
            </>
          )}
        />
      </SettingRow>
      <SettingRow stacked label={t.appearanceTextSize}>
        <Segmented<TextSizeId>
          label={t.appearanceTextSize}
          value={value.textSize}
          onValueChange={(id) => set('textSize', id)}
          options={TEXT_OPTIONS.map((o) => ({ ...o, disabled }))}
        />
      </SettingRow>
      <SettingRow stacked label={t.appearanceDensity} description={t.appearanceDensityHint}>
        <Segmented<DensityId>
          label={t.appearanceDensity}
          value={value.density}
          onValueChange={(id) => set('density', id)}
          options={DENSITY_OPTIONS.map((o) => ({ ...o, disabled }))}
        />
      </SettingRow>
      <SettingRow inline label={t.appearanceMonoNumbers} description={t.appearanceMonoNumbersHint}>
        <Switch
          aria-label={t.appearanceMonoNumbers}
          checked={value.monoNumbers}
          disabled={disabled}
          onCheckedChange={(on) => set('monoNumbers', on)}
        />
      </SettingRow>
    </div>
  );
}
