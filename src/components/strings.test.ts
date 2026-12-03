import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as S from './strings';

const groups = Object.entries(S).filter(([name]) => name.endsWith('_STRINGS') && name !== 'DEFAULT_STRINGS') as [
  string,
  Record<string, unknown>,
][];

describe('string groups', () => {
  it('(a) key sets are pairwise disjoint', () => {
    const seen = new Map<string, string>();
    for (const [name, group] of groups) {
      for (const key of Object.keys(group)) {
        expect(seen.get(key), `${key} is in both ${seen.get(key)} and ${name}`).toBeUndefined();
        seen.set(key, name);
      }
    }
    expect(groups.length).toBeGreaterThan(20);
  });

  it('(b) their union equals the keys of DEFAULT_STRINGS', () => {
    const union = groups.flatMap(([, g]) => Object.keys(g)).sort();
    expect(union).toEqual(Object.keys(S.DEFAULT_STRINGS).sort());
  });

  it('(c) DEFAULT_STRINGS keeps today\'s values', () => {
    expect(S.DEFAULT_STRINGS.close).toBe('Close');
    expect(S.DEFAULT_STRINGS.more).toBe('More');
    expect(S.DEFAULT_STRINGS.loading).toBe('Loading');
    expect(S.DEFAULT_STRINGS.themeToggleLabel('Light', 'Dark')).toBe('Theme: Light. Switch to Dark');
    expect(S.DEFAULT_STRINGS.inboxHappened(3)).toBe('Happened 3 times');
  });

  it('(e) the dashboard and appearance groups carry their copy', () => {
    expect(S.DASH_STRINGS.tileOpen).toBe('Open');
    expect(S.DEFAULT_STRINGS.kpiTrend('Orders')).toBe('Orders trend');
    expect(S.DEFAULT_STRINGS.deltaFlat).toBe('no change');
    expect(S.DEFAULT_STRINGS.dashMoveEarlier('Orders')).toBe('Move Orders earlier');
    expect(S.DEFAULT_STRINGS.dashHide('Orders')).toBe('Hide Orders');
    expect(S.DEFAULT_STRINGS.dashMoved('Orders', 2, 5)).toBe('Orders moved to position 2 of 5');
    expect(S.DEFAULT_STRINGS.dashAllShown).toBe('Every widget is on the dashboard.');
    expect(S.APPEARANCE_STRINGS.appearanceFontSample).toBe('Aa 0123 $1,950.00');
    expect(S.DEFAULT_STRINGS.appearanceMonoNumbersHint).toBe('Numbers line up in tables and headline figures.');
  });

  it('(d) no file under src/ other than provider.tsx, strings.ts, index.ts and tests uses the public string hooks', checkNoDirectHooks);
});

/** The body of test (d): no source file outside the allowed few reads the strings hooks or DEFAULT_STRINGS directly. */
function checkNoDirectHooks(): void {
  const root = join(__dirname, '..');
  const allowed = new Set(['components/provider.tsx', 'components/strings.ts', 'index.ts']);
  const bad: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name)) {
        const rel = relative(root, full).split(sep).join('/');
        if (allowed.has(rel)) continue;
        if (/useNishStrings\(|useNishConfig\(|DEFAULT_STRINGS/.test(readFileSync(full, 'utf8'))) bad.push(rel);
      }
    }
  };
  walk(root);
  expect(bad).toEqual([]);
}
