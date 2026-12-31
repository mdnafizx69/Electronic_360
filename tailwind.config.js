/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,html}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'Hind Siliguri', 'Noto Sans Bengali', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Hind Siliguri', 'Noto Sans Bengali', 'sans-serif'],
      },
      colors: {
        brand: {
          blue: '#2563EB',
          cyan: '#06B6D4',
          navy: '#0F172A',
        },
      },
      boxShadow: {
        'glow-blue': '0 20px 50px -20px rgba(37, 99, 235, 0.45)',
        'glow-cyan': '0 20px 50px -20px rgba(6, 182, 212, 0.45)',
        soft: '0 10px 40px -18px rgba(15, 23, 42, 0.25)',
      },
    },
  },
  plugins: [],
};
