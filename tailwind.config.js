/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          bg: '#FAFAF8',
          'bg-secondary': '#F5F5F0',
          text: '#1E293B',
          'text-secondary': '#64748B',
        },
        accent: {
          DEFAULT: '#7C9A82',
          hover: '#6B8A71',
          light: '#E8F0EA',
        },
        'soft-blue': '#8BA4C4',
        'lavender': '#A594C8',
        'warm-beige': '#D4C5A9',
        language: {
          english: '#8BA4C4',
          arabic: '#D4C5A9',
          mandarin: '#E8837C',
          korean: '#A594C8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans SC', 'Noto Sans KR', 'sans-serif'],
        arabic: ['Noto Sans Arabic', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
