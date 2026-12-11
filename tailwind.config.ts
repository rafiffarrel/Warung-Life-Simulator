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
      fontFamily: {
        sans: ['ui-rounded', '"SF Pro Rounded"', 'system-ui', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
