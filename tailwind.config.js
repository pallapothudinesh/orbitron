/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Orbitron', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Rajdhani', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        neon: {
          blue: '#00f0ff',
          purple: '#a855f7',
          orange: '#ff6b00',
          green: '#10b981',
          red: '#ef4444',
        },
        space: {
          950: '#040610',
          900: '#080c1c',
          800: '#0e1630',
        },
      },
      animation: {
        'pulse-glow': 'pulseGlow 2.4s ease-in-out infinite',
        'scanline': 'scanline 8s linear infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.75', filter: 'drop-shadow(0 0 8px rgba(0, 240, 255, 0.5))' },
          '50%': { opacity: '1', filter: 'drop-shadow(0 0 18px rgba(0, 240, 255, 0.9))' },
        },
        scanline: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
      },
    },
  },
  plugins: [],
};
