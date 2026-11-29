/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Legacy names mapped to CSS-variable CareClose palette (supports light + dark themes)
        primary: 'rgb(var(--color-ink) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)',
        'danger-ink': 'rgb(var(--color-danger-ink) / <alpha-value>)',
        watch: 'rgb(var(--color-watch) / <alpha-value>)',
        safe: 'rgb(var(--color-safe) / <alpha-value>)',
        bg: 'rgb(var(--color-alabaster) / <alpha-value>)',
        // CareClose tokens
        ink: 'rgb(var(--color-ink) / <alpha-value>)',
        alabaster: 'rgb(var(--color-alabaster) / <alpha-value>)',
        sand: 'rgb(var(--color-sand) / <alpha-value>)',
        sky: 'rgb(var(--color-sky) / <alpha-value>)',
        pink: 'rgb(var(--color-pink) / <alpha-value>)',
        lavender: 'rgb(var(--color-lavender) / <alpha-value>)',
        muted: 'rgb(var(--color-muted) / <alpha-value>)',
        outline: 'rgb(var(--color-outline) / <alpha-value>)',
        'outline-variant': 'rgb(var(--color-outline-variant) / <alpha-value>)',
        field: 'rgb(var(--color-field) / <alpha-value>)',
        container: 'rgb(var(--color-container) / <alpha-value>)',
        'surface-variant': 'rgb(var(--color-surface-variant) / <alpha-value>)',
        'warn-fill': 'rgb(var(--color-warn-fill) / <alpha-value>)',
        tertiary: 'rgb(var(--color-tertiary) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          'Sen',
          'system-ui',
          'Noto Sans',
          'Noto Sans Devanagari',
          'Noto Sans Tamil',
          'Noto Sans Telugu',
          'sans-serif',
        ],
        mono: ['DM Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        sm: '8px',
        DEFAULT: '12px',
        md: '16px',
        lg: '20px',
        xl: '24px',
        '2xl': '24px',
        full: '9999px',
      },
      spacing: {
        4.5: '18px',
        13: '52px',
        14: '56px',
        16: '64px',
        24: '96px',
      },
      boxShadow: {
        sm: 'none',
        DEFAULT: 'none',
        md: 'none',
        lg: 'none',
        xl: 'none',
      },
      transitionDuration: {
        120: '120ms',
        260: '260ms',
      },
    },
  },
  plugins: [],
};
