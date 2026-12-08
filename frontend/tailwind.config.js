/** @type {import('tailwindcss').Config} */
// Nord palette: Polar Night (dark), Snow Storm / Frost (light), Aurora green as the accent.
// Colours are RGB triplets in CSS variables so Tailwind opacity modifiers (e.g. bg-primary/10) work.
const token = (name) => `rgb(var(--${name}-rgb) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        sidebar: token('sidebar'),
        text: token('text'),
        muted: token('muted'),
        border: token('border'),
        primary: token('primary'),
        'primary-hover': token('primary-hover'),
        success: token('success'),
        warning: token('warning'),
        danger: token('danger'),
        // Fixed Nord tones used as text on aurora buttons and for chart series.
        ink: '#2E3440',
        'polar-1': '#3B4252',
        'polar-2': '#434C5E',
        'polar-3': '#4C566A',
        'frost-1': '#8FBCBB',
        'frost-2': '#88C0D0',
        'frost-3': '#81A1C1',
        'frost-4': '#5E81AC',
        'snow-0': '#ECEFF4',
        'snow-1': '#E5E9F0',
        'snow-2': '#D8DEE9',
        'aurora-green': '#A3BE8C',
        'aurora-yellow': '#EBCB8B',
        'aurora-red': '#BF616A',
        'aurora-purple': '#B48EAD',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 0 1px rgb(163 190 140 / 0.25), 0 20px 50px -20px rgb(163 190 140 / 0.45)',
      },
    },
  },
  plugins: [],
};
