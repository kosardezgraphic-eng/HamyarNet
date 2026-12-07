/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./App.tsx",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./utils/**/*.{js,ts,jsx,tsx}",
    "./*.{js,ts,jsx,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        'background-secondary': 'var(--background-secondary)',
        surface: 'var(--surface)',
        'surface-secondary': 'var(--surface-secondary)',
        card: 'var(--card)',
        'card-hover': 'var(--card-hover)',
        navbar: 'var(--navbar)',
        sidebar: 'var(--sidebar)',
        popover: 'var(--popover)',
        modal: 'var(--modal)',
        border: 'var(--border)',
        'border-soft': 'var(--border-soft)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        icon: 'var(--icon)',
        primary: 'var(--primary)',
        'primary-hover': 'var(--primary-hover)',
        'primary-active': 'var(--primary-active)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        danger: 'var(--danger)',
        overlay: 'var(--overlay)',
        glass: 'var(--glass)',
        'glass-border': 'var(--glass-border)',
      },
      boxShadow: {
        'theme-sm': 'var(--shadow-sm)',
        'theme-md': 'var(--shadow-md)',
        'theme-lg': 'var(--shadow-lg)',
      },
      fontFamily: {
        vazir: ['Vazirmatn', 'Tahoma', 'sans-serif'],
        orbitron: ['Orbitron', 'sans-serif'],
        playfair: ['Playfair Display', 'serif'],
        mono: ['Roboto Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      }
    },
  },
  plugins: [],
}
