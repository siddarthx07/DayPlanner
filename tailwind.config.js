/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        bg: {
          DEFAULT: '#0f1117',
          card: '#161b27',
          hover: '#1e2535',
          border: '#252d3d',
        },
        accent: {
          DEFAULT: '#f5a623',
          dim: '#c47d0e',
          glow: 'rgba(245,166,35,0.15)',
        },
        coral: '#ff6b6b',
        sage: '#52c7a0',
        sky: '#4fc3f7',
        text: {
          DEFAULT: '#e8dcc8',
          muted: '#8b95a8',
          dim: '#4a5568',
        }
      },
      boxShadow: {
        glow: '0 0 20px rgba(245,166,35,0.2)',
        card: '0 4px 24px rgba(0,0,0,0.4)',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16,1,0.3,1)',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp: { from: { opacity: 0, transform: 'translateY(12px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        pulseSoft: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.6 } },
      }
    },
  },
  plugins: [],
}
