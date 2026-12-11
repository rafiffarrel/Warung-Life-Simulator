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
      },
      keyframes: {
        'sale-pop': {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.9)' },
          '15%': { opacity: '1', transform: 'translateY(0) scale(1)' },
          '75%': { opacity: '1', transform: 'translateY(-10px)' },
          '100%': { opacity: '0', transform: 'translateY(-24px)' },
        },
        wobble: {
          '0%, 100%': { transform: 'translate(0, 0) rotate(0deg)' },
          '25%': { transform: 'translate(-3px, 1px) rotate(-6deg)' },
          '75%': { transform: 'translate(3px, -1px) rotate(6deg)' },
        },
      },
      animation: {
        'sale-pop': 'sale-pop 1.8s ease-out forwards',
        wobble: 'wobble 0.35s ease-in-out infinite',
      },
      fontFamily: {
        sans: ['ui-rounded', '"SF Pro Rounded"', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
