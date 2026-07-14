import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Semantic tokens (backed by CSS variables in globals.css) — theme the whole app here.
        canvas: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-2': 'var(--surface-2)',
        line: 'var(--line)',
        fg: {
          DEFAULT: 'var(--fg)',
          muted: 'var(--fg-muted)',
          subtle: 'var(--fg-subtle)',
        },
        // Soft indigo → dusty rose accent, tuned to read well on a light background.
        brand: {
          DEFAULT: '#6d6ae0',
          fg: '#ffffff',
          400: '#8b88e8',
          500: '#6d6ae0',
          600: '#5451c4',
        },
        ink: {
          950: '#faf9f7',
          900: '#ffffff',
          850: '#f2f1ee',
          800: '#e7e4de',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
      boxShadow: {
        // Soft, natural elevation — no neon glow.
        glow: '0 1px 2px rgba(109,106,224,0.10), 0 10px 30px -14px rgba(109,106,224,0.35)',
        card: '0 1px 2px rgba(17,16,15,0.04), 0 10px 28px -18px rgba(17,16,15,0.18)',
      },
      backgroundImage: {
        'brand-grad': 'linear-gradient(135deg,#8482e0 0%,#c98fb0 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
