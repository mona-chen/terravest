/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'terra-bg': '#F5F3EE',
        'terra-dark': '#1A1A1A',
        'terra-muted': '#6B6B6B',
        'terra-accent': '#8FB8A3',
        'relief': {
          ink: '#0B1F19',
          forest: '#10372B',
          slope: '#2E6349',
          sage: '#6D9E83',
          pale: '#B8D2C3',
          mist: '#E3EEE8',
          grass: '#D9BE5C',
          laterite: '#C0402A',
          ember: '#F0714F',
          basalt: '#2B1713',
        },
      },
      fontFamily: {
        'sora': ['Sora', 'system-ui', 'sans-serif'],
        'inter': ['Inter', 'system-ui', 'sans-serif'],
        'archivo': ['Archivo', 'system-ui', 'sans-serif'],
      },
      transitionTimingFunction: {
        'settle': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'rise-in': { from: { transform: 'translateY(105%)' }, to: { transform: 'translateY(0)' } },
        'fade-up': { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        'rise-in': 'rise-in 1.2s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-up': 'fade-up 0.9s cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
}
