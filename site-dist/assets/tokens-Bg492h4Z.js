var e=`/* Generated from src/tokens.mjs by scripts/build.mjs. Do not edit. */

:root {
  --nish-font-sans: 'Inter Variable', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --nish-font-mono: ui-monospace, 'Cascadia Code', 'JetBrains Mono', 'SF Mono', Menlo, Consolas, monospace;
  --nish-text-3xs: 0.625rem;
  --nish-text-3xs-lh: 0.875rem;
  --nish-text-2xs: 0.6875rem;
  --nish-text-2xs-lh: 1rem;
  --nish-text-xs: 0.75rem;
  --nish-text-xs-lh: 1.1rem;
  --nish-text-sm: 0.875rem;
  --nish-text-sm-lh: 1.35rem;
  --nish-text-base: 1rem;
  --nish-text-base-lh: 1.55rem;
  --nish-text-lg: 1.125rem;
  --nish-text-lg-lh: 1.65rem;
  --nish-text-xl: 1.25rem;
  --nish-text-xl-lh: 1.75rem;
  --nish-text-2xl: 1.5rem;
  --nish-text-2xl-lh: 2rem;
  --nish-text-3xl: 1.875rem;
  --nish-text-3xl-lh: 2.3rem;
  --nish-text-4xl: 2.25rem;
  --nish-text-4xl-lh: 2.6rem;
  --nish-weight-normal: 400;
  --nish-weight-medium: 500;
  --nish-weight-semibold: 600;
  --nish-weight-bold: 700;
  --nish-tracking-tight: -0.015em;
  --nish-tracking-caps: 0.08em;
  --nish-space-1: 4px;
  --nish-space-2: 8px;
  --nish-space-3: 12px;
  --nish-space-4: 16px;
  --nish-space-5: 20px;
  --nish-space-6: 24px;
  --nish-space-8: 32px;
  --nish-space-10: 40px;
  --nish-space-12: 48px;
  --nish-space-16: 64px;
  --nish-radius-xs: 4px;
  --nish-radius-sm: 8px;
  --nish-radius-card: 12px;
  --nish-radius-md: 14px;
  --nish-radius-lg: 20px;
  --nish-radius-pill: 999px;
  --nish-ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --nish-ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --nish-dur-fast: 160ms;
  --nish-dur-med: 320ms;
  --nish-z-base: 0;
  --nish-z-sticky: 20;
  --nish-z-dropdown: 40;
  --nish-z-modal: 50;
  --nish-z-toast: 60;
  --nish-z-tooltip: 100;
  --nish-dash-gap: 0.625rem;
  --nish-dash-pad: 0.75rem;
  --nish-page-max: 1120px;
  --nish-gutter: 16px;
  --nish-tap-min: 44px;
  --nish-focus-width: 2px;
  --nish-focus-offset: 2px;
  --nish-bp-sm: 640px;
  --nish-bp-md: 768px;
  --nish-bp-lg: 1024px;
  --nish-bp-xl: 1280px;
}

:root,
[data-theme] {
  --nish-shadow-card: 0 1px 2px color-mix(in srgb, var(--nish-scrim) 10%, transparent), 0 6px 20px -8px color-mix(in srgb, var(--nish-scrim) 22%, transparent);
  --nish-shadow-pop: 0 4px 12px -2px color-mix(in srgb, var(--nish-scrim) 24%, transparent), 0 12px 32px -8px color-mix(in srgb, var(--nish-scrim) 30%, transparent);
  --nish-shadow-modal: 0 24px 64px -16px color-mix(in srgb, var(--nish-scrim) 45%, transparent);
  --nish-accent-soft: color-mix(in srgb, var(--nish-accent) 14%, transparent);
  --nish-accent-soft-solid: color-mix(in srgb, var(--nish-accent) 14%, var(--nish-bg));
  --nish-ok-soft: color-mix(in srgb, var(--nish-ok) 14%, transparent);
  --nish-ok-soft-solid: color-mix(in srgb, var(--nish-ok) 14%, var(--nish-bg));
  --nish-loss-soft: color-mix(in srgb, var(--nish-loss) 14%, transparent);
  --nish-loss-soft-solid: color-mix(in srgb, var(--nish-loss) 14%, var(--nish-bg));
  --nish-warn-soft: color-mix(in srgb, var(--nish-warn) 14%, transparent);
  --nish-warn-soft-solid: color-mix(in srgb, var(--nish-warn) 14%, var(--nish-bg));
  --nish-info-soft: color-mix(in srgb, var(--nish-info) 14%, transparent);
  --nish-info-soft-solid: color-mix(in srgb, var(--nish-info) 14%, var(--nish-bg));
  --nish-emerald-soft: color-mix(in srgb, var(--nish-emerald) 14%, transparent);
  --nish-emerald-soft-solid: color-mix(in srgb, var(--nish-emerald) 14%, var(--nish-bg));
  --nish-indigo-soft: color-mix(in srgb, var(--nish-indigo) 14%, transparent);
  --nish-indigo-soft-solid: color-mix(in srgb, var(--nish-indigo) 14%, var(--nish-bg));
  --nish-amber-soft: color-mix(in srgb, var(--nish-amber) 14%, transparent);
  --nish-amber-soft-solid: color-mix(in srgb, var(--nish-amber) 14%, var(--nish-bg));
  --nish-lime-soft: color-mix(in srgb, var(--nish-lime) 14%, transparent);
  --nish-lime-soft-solid: color-mix(in srgb, var(--nish-lime) 14%, var(--nish-bg));
  --nish-rose-soft: color-mix(in srgb, var(--nish-rose) 14%, transparent);
  --nish-rose-soft-solid: color-mix(in srgb, var(--nish-rose) 14%, var(--nish-bg));
  --nish-sky-soft: color-mix(in srgb, var(--nish-sky) 14%, transparent);
  --nish-sky-soft-solid: color-mix(in srgb, var(--nish-sky) 14%, var(--nish-bg));
  --nish-violet-soft: color-mix(in srgb, var(--nish-violet) 14%, transparent);
  --nish-violet-soft-solid: color-mix(in srgb, var(--nish-violet) 14%, var(--nish-bg));
  --nish-teal-soft: color-mix(in srgb, var(--nish-teal) 14%, transparent);
  --nish-teal-soft-solid: color-mix(in srgb, var(--nish-teal) 14%, var(--nish-bg));
  --nish-focus: var(--nish-accent);
}

:root,
[data-theme='dark'] {
  color-scheme: dark;
  --nish-bg: #0a0b0f;
  --nish-surface: #111218;
  --nish-elevated: #191b23;
  --nish-overlay: #22252f;
  --nish-line: #262935;
  --nish-line-strong: #3a3e4d;
  --nish-line-control: #666975;
  --nish-hi: #ececf1;
  --nish-hi2: #a8aab7;
  --nish-hi3: #8a8d9b;
  --nish-ghost: #6b6e7c;
  --nish-accent: #8b93ff;
  --nish-accent2: #c084fc;
  --nish-on-accent: #0a0b0f;
  --nish-on-accent2: #0a0b0f;
  --nish-on-ok: #0a0b0f;
  --nish-on-loss: #0a0b0f;
  --nish-on-warn: #0a0b0f;
  --nish-on-info: #0a0b0f;
  --nish-ok: #34d399;
  --nish-loss: #f87171;
  --nish-warn: #fbbf24;
  --nish-info: #38bdf8;
  --nish-ok-fill: #34d399;
  --nish-loss-fill: #f87171;
  --nish-warn-fill: #fbbf24;
  --nish-info-fill: #38bdf8;
  --nish-scrim: #000000;
  --nish-invert-bg: #ececf1;
  --nish-invert-text: #111218;
  --nish-chart-1: #8b93ff;
  --nish-chart-2: #34d399;
  --nish-chart-3: #fbbf24;
  --nish-chart-4: #fb7185;
  --nish-chart-5: #38bdf8;
  --nish-chart-6: #c084fc;
  --nish-chart-7: #fb923c;
  --nish-chart-8: #a3e635;
  --nish-emerald: #34d399;
  --nish-indigo: #8b93ff;
  --nish-amber: #fbbf24;
  --nish-lime: #a3e635;
  --nish-rose: #fb7185;
  --nish-sky: #38bdf8;
  --nish-violet: #c084fc;
  --nish-teal: #2dd4bf;
}

@media (prefers-color-scheme: light) {
  :root:not([data-theme]) {
    color-scheme: light;
    --nish-bg: #f7f6f3;
    --nish-surface: #ffffff;
    --nish-elevated: #f1f0ec;
    --nish-overlay: #e6e4de;
    --nish-line: #e2e0da;
    --nish-line-strong: #c9c6bd;
    --nish-line-control: #8a8881;
    --nish-hi: #17171c;
    --nish-hi2: #4f515c;
    --nish-hi3: #626470;
    --nish-ghost: #8a8c98;
    --nish-accent: #4338ca;
    --nish-accent2: #7e22ce;
    --nish-on-accent: #ffffff;
    --nish-on-accent2: #ffffff;
    --nish-on-ok: #0a0a0c;
    --nish-on-loss: #ffffff;
    --nish-on-warn: #0a0a0c;
    --nish-on-info: #0a0a0c;
    --nish-ok: #065f46;
    --nish-loss: #a91b1b;
    --nish-warn: #92400e;
    --nish-info: #075985;
    --nish-ok-fill: #059669;
    --nish-loss-fill: #dc2626;
    --nish-warn-fill: #c96d06;
    --nish-info-fill: #0284c7;
    --nish-scrim: #17171c;
    --nish-invert-bg: #17171c;
    --nish-invert-text: #f7f6f3;
    --nish-chart-1: #6366f1;
    --nish-chart-2: #059669;
    --nish-chart-3: #c96d06;
    --nish-chart-4: #f43f5e;
    --nish-chart-5: #0284c7;
    --nish-chart-6: #a855f7;
    --nish-chart-7: #ea580c;
    --nish-chart-8: #5a910c;
    --nish-emerald: #046d4f;
    --nish-indigo: #4e45e3;
    --nish-amber: #9b4708;
    --nish-lime: #41690d;
    --nish-rose: #b8113a;
    --nish-sky: #036499;
    --nish-violet: #7e22ce;
    --nish-teal: #0e6b64;
  }
}

[data-theme='light'] {
  color-scheme: light;
  --nish-bg: #f7f6f3;
  --nish-surface: #ffffff;
  --nish-elevated: #f1f0ec;
  --nish-overlay: #e6e4de;
  --nish-line: #e2e0da;
  --nish-line-strong: #c9c6bd;
  --nish-line-control: #8a8881;
  --nish-hi: #17171c;
  --nish-hi2: #4f515c;
  --nish-hi3: #626470;
  --nish-ghost: #8a8c98;
  --nish-accent: #4338ca;
  --nish-accent2: #7e22ce;
  --nish-on-accent: #ffffff;
  --nish-on-accent2: #ffffff;
  --nish-on-ok: #0a0a0c;
  --nish-on-loss: #ffffff;
  --nish-on-warn: #0a0a0c;
  --nish-on-info: #0a0a0c;
  --nish-ok: #065f46;
  --nish-loss: #a91b1b;
  --nish-warn: #92400e;
  --nish-info: #075985;
  --nish-ok-fill: #059669;
  --nish-loss-fill: #dc2626;
  --nish-warn-fill: #c96d06;
  --nish-info-fill: #0284c7;
  --nish-scrim: #17171c;
  --nish-invert-bg: #17171c;
  --nish-invert-text: #f7f6f3;
  --nish-chart-1: #6366f1;
  --nish-chart-2: #059669;
  --nish-chart-3: #c96d06;
  --nish-chart-4: #f43f5e;
  --nish-chart-5: #0284c7;
  --nish-chart-6: #a855f7;
  --nish-chart-7: #ea580c;
  --nish-chart-8: #5a910c;
  --nish-emerald: #046d4f;
  --nish-indigo: #4e45e3;
  --nish-amber: #9b4708;
  --nish-lime: #41690d;
  --nish-rose: #b8113a;
  --nish-sky: #036499;
  --nish-violet: #7e22ce;
  --nish-teal: #0e6b64;
}

[data-theme='slate'] {
  color-scheme: dark;
  --nish-bg: #18181b;
  --nish-surface: #202024;
  --nish-elevated: #2c2c32;
  --nish-overlay: #36363d;
  --nish-line: #3a3a42;
  --nish-line-strong: #52525b;
  --nish-line-control: #77777e;
  --nish-hi: #f4f4f5;
  --nish-hi2: #b8b8c0;
  --nish-hi3: #a0a0a8;
  --nish-ghost: #71717a;
  --nish-accent: #a5b4fc;
  --nish-accent2: #c084fc;
  --nish-on-accent: #18181b;
  --nish-on-accent2: #18181b;
  --nish-on-ok: #18181b;
  --nish-on-loss: #18181b;
  --nish-on-warn: #18181b;
  --nish-on-info: #18181b;
  --nish-ok: #4ade80;
  --nish-loss: #fda4af;
  --nish-warn: #facc15;
  --nish-info: #38bdf8;
  --nish-ok-fill: #4ade80;
  --nish-loss-fill: #fda4af;
  --nish-warn-fill: #facc15;
  --nish-info-fill: #38bdf8;
  --nish-scrim: #000000;
  --nish-invert-bg: #f4f4f5;
  --nish-invert-text: #202024;
  --nish-chart-1: #818cf8;
  --nish-chart-2: #4ade80;
  --nish-chart-3: #facc15;
  --nish-chart-4: #fb7185;
  --nish-chart-5: #38bdf8;
  --nish-chart-6: #c084fc;
  --nish-chart-7: #fb923c;
  --nish-chart-8: #a3e635;
  --nish-emerald: #34d399;
  --nish-indigo: #9aa1ff;
  --nish-amber: #fbbf24;
  --nish-lime: #a3e635;
  --nish-rose: #fc8395;
  --nish-sky: #38bdf8;
  --nish-violet: #c792fc;
  --nish-teal: #2dd4bf;
}

[data-theme='terminal'] {
  color-scheme: dark;
  --nish-bg: #050807;
  --nish-surface: #0c110e;
  --nish-elevated: #141c17;
  --nish-overlay: #1c2820;
  --nish-line: #233028;
  --nish-line-strong: #34483b;
  --nish-line-control: #5c6c61;
  --nish-hi: #d1fae5;
  --nish-hi2: #8fc4a8;
  --nish-hi3: #74a68b;
  --nish-ghost: #4f7a62;
  --nish-accent: #34d399;
  --nish-accent2: #2dd4bf;
  --nish-on-accent: #050807;
  --nish-on-accent2: #050807;
  --nish-on-ok: #050807;
  --nish-on-loss: #050807;
  --nish-on-warn: #050807;
  --nish-on-info: #050807;
  --nish-ok: #4ade80;
  --nish-loss: #f87171;
  --nish-warn: #fbbf24;
  --nish-info: #67e8f9;
  --nish-ok-fill: #4ade80;
  --nish-loss-fill: #f87171;
  --nish-warn-fill: #fbbf24;
  --nish-info-fill: #67e8f9;
  --nish-scrim: #000000;
  --nish-invert-bg: #d1fae5;
  --nish-invert-text: #0c110e;
  --nish-chart-1: #34d399;
  --nish-chart-2: #67e8f9;
  --nish-chart-3: #fbbf24;
  --nish-chart-4: #f87171;
  --nish-chart-5: #a3e635;
  --nish-chart-6: #c084fc;
  --nish-chart-7: #fb923c;
  --nish-chart-8: #2dd4bf;
  --nish-emerald: #34d399;
  --nish-indigo: #8b93ff;
  --nish-amber: #fbbf24;
  --nish-lime: #a3e635;
  --nish-rose: #fb7185;
  --nish-sky: #38bdf8;
  --nish-violet: #c084fc;
  --nish-teal: #2dd4bf;
}

[data-theme='mocha'] {
  color-scheme: dark;
  --nish-bg: #1c1917;
  --nish-surface: #292524;
  --nish-elevated: #393432;
  --nish-overlay: #44403c;
  --nish-line: #44403c;
  --nish-line-strong: #57534e;
  --nish-line-control: #83807c;
  --nish-hi: #f5f0eb;
  --nish-hi2: #c6c0bb;
  --nish-hi3: #b2ada8;
  --nish-ghost: #78716c;
  --nish-accent: #fdba74;
  --nish-accent2: #f472b6;
  --nish-on-accent: #1c1917;
  --nish-on-accent2: #1c1917;
  --nish-on-ok: #1c1917;
  --nish-on-loss: #1c1917;
  --nish-on-warn: #1c1917;
  --nish-on-info: #1c1917;
  --nish-ok: #4ade80;
  --nish-loss: #fca5a5;
  --nish-warn: #facc15;
  --nish-info: #7dd3fc;
  --nish-ok-fill: #4ade80;
  --nish-loss-fill: #fca5a5;
  --nish-warn-fill: #facc15;
  --nish-info-fill: #7dd3fc;
  --nish-scrim: #000000;
  --nish-invert-bg: #f5f0eb;
  --nish-invert-text: #292524;
  --nish-chart-1: #fb923c;
  --nish-chart-2: #4ade80;
  --nish-chart-3: #facc15;
  --nish-chart-4: #f472b6;
  --nish-chart-5: #7dd3fc;
  --nish-chart-6: #c4b5fd;
  --nish-chart-7: #f87171;
  --nish-chart-8: #bef264;
  --nish-emerald: #34d399;
  --nish-indigo: #a9afff;
  --nish-amber: #fbbf24;
  --nish-lime: #a3e635;
  --nish-rose: #fc99a7;
  --nish-sky: #3ebff8;
  --nish-violet: #cfa2fd;
  --nish-teal: #2dd4bf;
}

[data-theme='ocean'] {
  color-scheme: dark;
  --nish-bg: #020c18;
  --nish-surface: #061528;
  --nish-elevated: #0a243e;
  --nish-overlay: #103658;
  --nish-line: #123050;
  --nish-line-strong: #1f4a72;
  --nish-line-control: #507291;
  --nish-hi: #e0f2fe;
  --nish-hi2: #9ccde6;
  --nish-hi3: #6fa9c6;
  --nish-ghost: #3f7392;
  --nish-accent: #38bdf8;
  --nish-accent2: #a78bfa;
  --nish-on-accent: #020c18;
  --nish-on-accent2: #020c18;
  --nish-on-ok: #020c18;
  --nish-on-loss: #020c18;
  --nish-on-warn: #020c18;
  --nish-on-info: #020c18;
  --nish-ok: #34d399;
  --nish-loss: #fb7185;
  --nish-warn: #fbbf24;
  --nish-info: #7dd3fc;
  --nish-ok-fill: #34d399;
  --nish-loss-fill: #fb7185;
  --nish-warn-fill: #fbbf24;
  --nish-info-fill: #7dd3fc;
  --nish-scrim: #000000;
  --nish-invert-bg: #38bdf8;
  --nish-invert-text: #020c18;
  --nish-chart-1: #38bdf8;
  --nish-chart-2: #34d399;
  --nish-chart-3: #fbbf24;
  --nish-chart-4: #fb7185;
  --nish-chart-5: #a78bfa;
  --nish-chart-6: #2dd4bf;
  --nish-chart-7: #fb923c;
  --nish-chart-8: #a3e635;
  --nish-emerald: #34d399;
  --nish-indigo: #8b93ff;
  --nish-amber: #fbbf24;
  --nish-lime: #a3e635;
  --nish-rose: #fb7185;
  --nish-sky: #38bdf8;
  --nish-violet: #c084fc;
  --nish-teal: #2dd4bf;
}

[data-theme='contrast'] {
  color-scheme: dark;
  --nish-bg: #000000;
  --nish-surface: #080808;
  --nish-elevated: #141414;
  --nish-overlay: #222222;
  --nish-line: #4a4a4a;
  --nish-line-strong: #8a8a8a;
  --nish-line-control: #8a8a8a;
  --nish-hi: #ffffff;
  --nish-hi2: #d4d4d4;
  --nish-hi3: #bdbdbd;
  --nish-ghost: #8f8f8f;
  --nish-accent: #ffd60a;
  --nish-accent2: #7dd3fc;
  --nish-on-accent: #000000;
  --nish-on-accent2: #000000;
  --nish-on-ok: #000000;
  --nish-on-loss: #000000;
  --nish-on-warn: #000000;
  --nish-on-info: #000000;
  --nish-ok: #4ade80;
  --nish-loss: #ff6b6b;
  --nish-warn: #ffd60a;
  --nish-info: #7dd3fc;
  --nish-ok-fill: #4ade80;
  --nish-loss-fill: #ff6b6b;
  --nish-warn-fill: #ffd60a;
  --nish-info-fill: #7dd3fc;
  --nish-scrim: #000000;
  --nish-invert-bg: #ffffff;
  --nish-invert-text: #000000;
  --nish-chart-1: #ffd60a;
  --nish-chart-2: #4ade80;
  --nish-chart-3: #7dd3fc;
  --nish-chart-4: #ff6b6b;
  --nish-chart-5: #c4b5fd;
  --nish-chart-6: #fb923c;
  --nish-chart-7: #f9a8d4;
  --nish-chart-8: #bef264;
  --nish-emerald: #34d399;
  --nish-indigo: #8b93ff;
  --nish-amber: #fbbf24;
  --nish-lime: #a3e635;
  --nish-rose: #fb7185;
  --nish-sky: #38bdf8;
  --nish-violet: #c084fc;
  --nish-teal: #2dd4bf;
}

/* Appearance presets (APPEARANCE in src/tokens.mjs), switched by data-nish-* attributes on <html>. */
:root[data-scheme='light'][data-nish-accent='indigo']:not([data-theme='contrast']) { --nish-accent: #4338ca; --nish-on-accent: #ffffff; }
:root[data-scheme='dark'][data-nish-accent='indigo']:not([data-theme='contrast']) { --nish-accent: #a5b4fc; --nish-on-accent: #0a0b0f; }
:root[data-scheme='light'][data-nish-accent='sky']:not([data-theme='contrast']) { --nish-accent: #075985; --nish-on-accent: #ffffff; }
:root[data-scheme='dark'][data-nish-accent='sky']:not([data-theme='contrast']) { --nish-accent: #7dd3fc; --nish-on-accent: #0a0b0f; }
:root[data-scheme='light'][data-nish-accent='teal']:not([data-theme='contrast']) { --nish-accent: #115e59; --nish-on-accent: #ffffff; }
:root[data-scheme='dark'][data-nish-accent='teal']:not([data-theme='contrast']) { --nish-accent: #5eead4; --nish-on-accent: #0a0b0f; }
:root[data-scheme='light'][data-nish-accent='emerald']:not([data-theme='contrast']) { --nish-accent: #065f46; --nish-on-accent: #ffffff; }
:root[data-scheme='dark'][data-nish-accent='emerald']:not([data-theme='contrast']) { --nish-accent: #6ee7b7; --nish-on-accent: #0a0b0f; }
:root[data-scheme='light'][data-nish-accent='amber']:not([data-theme='contrast']) { --nish-accent: #92400e; --nish-on-accent: #ffffff; }
:root[data-scheme='dark'][data-nish-accent='amber']:not([data-theme='contrast']) { --nish-accent: #fcd34d; --nish-on-accent: #0a0b0f; }
:root[data-scheme='light'][data-nish-accent='rose']:not([data-theme='contrast']) { --nish-accent: #9f1239; --nish-on-accent: #ffffff; }
:root[data-scheme='dark'][data-nish-accent='rose']:not([data-theme='contrast']) { --nish-accent: #fda4af; --nish-on-accent: #0a0b0f; }
:root[data-scheme='light'][data-nish-accent='violet']:not([data-theme='contrast']) { --nish-accent: #6d28d9; --nish-on-accent: #ffffff; }
:root[data-scheme='dark'][data-nish-accent='violet']:not([data-theme='contrast']) { --nish-accent: #c4b5fd; --nish-on-accent: #0a0b0f; }
:root[data-nish-font='geist'] { --nish-font-sans: 'Geist Variable', ui-sans-serif, system-ui, sans-serif; }
:root[data-nish-font='plex'] { --nish-font-sans: 'IBM Plex Sans Variable', ui-sans-serif, system-ui, sans-serif; }
:root[data-nish-font='manrope'] { --nish-font-sans: 'Manrope Variable', ui-sans-serif, system-ui, sans-serif; }
:root[data-nish-font='serif'] { --nish-font-sans: 'Source Serif 4 Variable', ui-serif, Georgia, serif; }
:root[data-nish-font='mono'] { --nish-font-sans: 'JetBrains Mono Variable', ui-monospace, monospace; }
:root[data-nish-font='system'] { --nish-font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
:root[data-nish-text='sm'] { font-size: 15px; }
:root[data-nish-text='lg'] { font-size: 17px; }
:root[data-nish-density='comfortable'] { --nish-dash-gap: 1rem; --nish-dash-pad: 1rem; }
:root[data-nish-mono-numbers] .tabular-nums { font-family: var(--nish-font-mono); }
.nish-accent-swatch[data-accent='theme'] { background: var(--nish-accent); }
.nish-accent-swatch[data-accent='indigo'] { background: linear-gradient(135deg, #4338ca 50%, #a5b4fc 50%); }
.nish-accent-swatch[data-accent='sky'] { background: linear-gradient(135deg, #075985 50%, #7dd3fc 50%); }
.nish-accent-swatch[data-accent='teal'] { background: linear-gradient(135deg, #115e59 50%, #5eead4 50%); }
.nish-accent-swatch[data-accent='emerald'] { background: linear-gradient(135deg, #065f46 50%, #6ee7b7 50%); }
.nish-accent-swatch[data-accent='amber'] { background: linear-gradient(135deg, #92400e 50%, #fcd34d 50%); }
.nish-accent-swatch[data-accent='rose'] { background: linear-gradient(135deg, #9f1239 50%, #fda4af 50%); }
.nish-accent-swatch[data-accent='violet'] { background: linear-gradient(135deg, #6d28d9 50%, #c4b5fd 50%); }
.nish-font-sample[data-font='inter'] { font-family: 'Inter Variable', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
.nish-font-sample[data-font='geist'] { font-family: 'Geist Variable', ui-sans-serif, system-ui, sans-serif; }
.nish-font-sample[data-font='plex'] { font-family: 'IBM Plex Sans Variable', ui-sans-serif, system-ui, sans-serif; }
.nish-font-sample[data-font='manrope'] { font-family: 'Manrope Variable', ui-sans-serif, system-ui, sans-serif; }
.nish-font-sample[data-font='serif'] { font-family: 'Source Serif 4 Variable', ui-serif, Georgia, serif; }
.nish-font-sample[data-font='mono'] { font-family: 'JetBrains Mono Variable', ui-monospace, monospace; }
.nish-font-sample[data-font='system'] { font-family: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
`;export{e as default};