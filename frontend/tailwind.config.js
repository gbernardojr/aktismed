/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eefbf7',
          100: '#d5f5e9',
          500: '#12a879',
          600: '#0c8b65',
          700: '#0b6e52',
          900: '#074635',
        },
        ink: '#172522',
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 10px 30px -20px rgba(7, 70, 53, 0.35)',
      },
    },
  },
  plugins: [],
}
