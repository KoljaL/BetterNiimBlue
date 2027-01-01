# Farbschema 

```CSS
/* LabelPrint Farbpaletten (Light & Dark) */
:root {
  color-scheme: light;

  /* Markenfarben aus dem Logo */
  --lp-violet: #6a359c;
  --lp-violet-strong: #4a2270;
  --lp-violet-soft: #9a60d4;
  --lp-brown: #4b3126;
  --lp-brown-dark: #261610;

  /* Flächen & Hintergründe (Light) */
  --lp-bg: #f6f4f9;
  --lp-surface: #ffffff;
  --lp-surface-muted: #ece6f3;
  --lp-border: #d4c8e3;

  /* Textfarben (Light) */
  --lp-text: #261610;
  --lp-text-muted: #5c4b59;
  --lp-text-on-accent: #ffffff;

  /* Interaktive Zustände & Akzente (Light) */
  --lp-accent: var(--lp-violet);
  --lp-accent-hover: var(--lp-violet-strong);
  --lp-focus-ring: #9a5fd1;

  /* Statusfarben (Light) */
  --lp-success: #1f7a4c;
  --lp-warning: #9a5b00;
  --lp-danger: #b42318;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;

    --lp-bg: #170e21;
    --lp-surface: #231531;
    --lp-surface-muted: #321f45;
    --lp-border: #4d3563;

    --lp-text: #f3eef8;
    --lp-text-muted: #c2b3d1;
    --lp-text-on-accent: #ffffff;

    --lp-accent: #9a60d4;
    --lp-accent-hover: #b07ce8;
    --lp-focus-ring: #c7a6f0;

    --lp-success: #4ade80;
    --lp-warning: #fbbf24;
    --lp-danger: #f87171;
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;

  --lp-bg: #170e21;
  --lp-surface: #231531;
  --lp-surface-muted: #321f45;
  --lp-border: #4d3563;

  --lp-text: #f3eef8;
  --lp-text-muted: #c2b3d1;
  --lp-text-on-accent: #ffffff;

  --lp-accent: #9a60d4;
  --lp-accent-hover: #b07ce8;
  --lp-focus-ring: #c7a6f0;

  --lp-success: #4ade80;
  --lp-warning: #fbbf24;
  --lp-danger: #f87171;
}```