/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'teal-900': '#072C2E',
        'teal-700': '#0A3D3F',
        'teal-100': '#E4EEEB',
        'vermilion-500': '#FF5B35',
        'vermilion-700': '#C9381A',
        'chalk-50': '#F6F3EE',
        white: '#FFFFFF',
        'stone-200': '#DDD8CE',
        'ink-900': '#121816',
        'ink-500': '#5C6663',
        success: '#1F7A55',
        error: '#B3261E',
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        serif: ['Instrument Serif', 'Georgia', 'serif'],
        arabic: ['IBM Plex Sans Arabic', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
