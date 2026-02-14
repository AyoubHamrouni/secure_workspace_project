/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#05070a',
          lighter: '#0a0d12',
          card: '#0f141d',
          border: '#1a222e',
          accent: '#1e293b',
        },
        cyan: {
          DEFAULT: '#00e0ff',
          glow: 'rgba(0, 224, 255, 0.15)',
          muted: 'rgba(0, 224, 255, 0.05)',
        },
        slate: {
          950: '#020617',
        }
      },
      fontFamily: {
        cyber: ['Inter', 'system-ui', 'sans-serif'],
        data: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'premium': '0 40px 100px rgba(0, 0, 0, 0.8)',
        'glow-cyan': '0 0 30px rgba(0, 224, 255, 0.1)',
        'inner-glow': 'inset 0 0 20px rgba(0, 224, 255, 0.05)',
      },
      animation: {
        'scan': 'scan 8s linear infinite',
        'pulse-glow': 'pulse-glow 4s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        scan: {
          '0%': { top: '0%' },
          '100%': { top: '100%' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: 0.05 },
          '50%': { opacity: 0.15 },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [],
}
