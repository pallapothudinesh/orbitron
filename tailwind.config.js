/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        orbitron: {
          navy: '#0B1220',
          card: '#131F33',
          border: '#293A54',
          orange: '#F4A12F',
          blue: '#2789D8',
          white: '#F6F8FC',
          steel: '#657386',
          green: '#172D28',
        },
        neon: {
          blue: '#2789D8',
          purple: '#2789D8',
          orange: '#F4A12F',
          green: '#172D28',
          red: '#ef4444',
        },
        space: {
          950: '#0B1220',
          900: '#131F33',
          800: '#1A2942',
        },
      },
      animation: {
        'pulse-glow': 'pulseGlow 2.4s ease-in-out infinite',
        scanline: 'scanline 8s linear infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { opacity: '0.78', filter: 'drop-shadow(0 0 8px rgba(39, 137, 216, 0.45))' },
          '50%': { opacity: '1', filter: 'drop-shadow(0 0 18px rgba(244, 161, 47, 0.7))' },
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
