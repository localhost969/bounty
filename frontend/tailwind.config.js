/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0d1117',
        surface: '#161b22',
        surfaceHover: '#21262d',
        border: '#30363d',
        textPrimary: '#e6edf3',
        textMuted: '#8b949e',
        accentGreen: '#3fb950',
        accentBlue: '#58a6ff',
        accentRed: '#f85149',
        accentYellow: '#d29922',
        accentPurple: '#a371f7',
      },
      fontFamily: {
        mono: ['Fira Code', 'Monaco', 'Consolas', 'Courier New', 'monospace'],
      }
    },
  },
  plugins: [],
};
