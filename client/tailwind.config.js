/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        twilight: {
          950: '#060813',
          900: '#0b1022',
          850: '#111830',
          800: '#182240',
        },
        brass: {
          200: '#f5e2b8',
          300: '#e6c580',
          400: '#d4a654',
          500: '#b88635',
          600: '#8f6321',
        },
        wax: {
          600: '#9e3338',
          700: '#7e2228',
          800: '#5c171d',
          900: '#3f0e14',
        },
      },
      boxShadow: {
        sanctuary: '0 24px 80px -20px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(245, 226, 184, 0.14)',
        goldGlow: '0 0 36px rgba(212, 166, 84, 0.35)',
        crimsonGlow: '0 0 28px rgba(220, 68, 76, 0.45)',
      },
    },
  },
  plugins: [],
};
