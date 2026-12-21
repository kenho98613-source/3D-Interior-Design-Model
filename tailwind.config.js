/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          canvas: '#F8F4EC',
          surface: '#FAF7F2',
          wall: '#F2ECE4',
          cabinet: '#F4EFE8',
          sand: '#E5DDD0',
          oak: '#D3AE84',
          caramel: '#B5845A',
          taupe: '#7A6F64',
          espresso: '#2C2621',
          terracotta: '#7A3B14',
          amber: '#E8A85A',
        },
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans TC"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['"Cormorant Garamond"', '"Noto Serif TC"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        glass: '0 12px 32px rgba(40, 32, 24, 0.12)',
        'glass-sm': '0 4px 16px rgba(40, 32, 24, 0.08)',
      },
    },
  },
  plugins: [],
};
