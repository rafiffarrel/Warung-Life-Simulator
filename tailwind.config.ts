import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        terracotta: { DEFAULT: '#c4643f', dark: '#9c4a2c', light: '#e08a63' },
        paddy: { DEFAULT: '#6fa84a', dark: '#4f7f33', light: '#a3cf72' },
        cream: { DEFAULT: '#f4e9d4', dark: '#e3d3b3' },
        teal: { DEFAULT: '#2f8f8a', dark: '#1f6663', light: '#5fb8b2' },
        ink: { DEFAULT: '#2b2420', soft: '#5a4d44' },
        sun: { DEFAULT: '#f2b632' },
      },
      keyframes: {
        'sale-pop': {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.9)' },
          '15%': { opacity: '1', transform: 'translateY(0) scale(1)' },
          '75%': { opacity: '1', transform: 'translateY(-10px)' },
          '100%': { opacity: '0', transform: 'translateY(-24px)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.6) rotate(-4deg)' },
          '60%': { opacity: '1', transform: 'scale(1.06) rotate(1deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(0deg)' },
        },
        scan: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(5.5rem)' },
        },
        bump: {
          '0%, 100%': { transform: 'scale(1)' },
          '35%': { transform: 'scale(1.12)' },
        },
        'sheet-in': {
          '0%': { opacity: '0', transform: 'translateY(28px) scale(0.98)' },
          '70%': { opacity: '1', transform: 'translateY(-4px) scale(1.005)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(-14px) scale(0.9)' },
          '65%': { opacity: '1', transform: 'translateY(2px) scale(1.04)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        confetti: {
          // Shoots up fast, then falls with gravity while fading.
          '0%': {
            opacity: '1',
            transform: 'translate(-50%, 0) rotate(0deg)',
            animationTimingFunction: 'cubic-bezier(0.1, 0.75, 0.3, 1)',
          },
          '35%': {
            opacity: '1',
            transform:
              'translate(calc(-50% + var(--x) * 0.6), var(--peak)) rotate(calc(var(--spin) * 0.4))',
            animationTimingFunction: 'cubic-bezier(0.45, 0, 0.85, 0.6)',
          },
          '100%': {
            opacity: '0',
            transform: 'translate(calc(-50% + var(--x)), var(--fall)) rotate(var(--spin))',
          },
        },
        wobble: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '25%': { transform: 'translate(-3px, 1px) rotate(-6deg)' },
          '75%': { transform: 'translate(3px, -1px) rotate(6deg)' },
        },
      },
      animation: {
        'sale-pop': 'sale-pop 1.8s ease-out forwards',
        bump: 'bump 0.35s ease-out',
        'sheet-in': 'sheet-in 0.32s cubic-bezier(0.2, 0.9, 0.3, 1) both',
        'fade-in': 'fade-in 0.2s ease-out both',
        'toast-in': 'toast-in 0.35s ease-out both',
        confetti: 'confetti 1.8s linear both',
        wobble: 'wobble 0.35s ease-in-out infinite',
        'pop-in': 'pop-in 0.45s ease-out both',
        scan: 'scan 1.2s ease-in-out infinite',
      },
      fontFamily: {
        sans: ['ui-rounded', '"SF Pro Rounded"', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
