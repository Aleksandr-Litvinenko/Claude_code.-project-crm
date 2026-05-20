import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        accent: '#378ADD',
        'accent-dark': '#2a6bb0',
      },
    },
  },
  plugins: [],
} satisfies Config;
