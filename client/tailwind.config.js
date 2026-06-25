/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        music: {
          950: '#060813',
          900: '#0b0f19',
          800: '#141a2e',
          700: '#1e294b',
          600: '#2e3d75',
          primary: '#6366f1', // Indigo accent
          secondary: '#14b8a6', // Teal accent
          highlight: '#ec4899', // Pink highlight
        }
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
