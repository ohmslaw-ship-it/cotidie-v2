/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        s1: 'var(--s1)',
        s2: 'var(--s2)',
        s3: 'var(--s3)',
        line: 'var(--line)',
        sb: 'var(--sb)',
        tx: 'var(--tx)',
        'tx-2': 'var(--tx2)',
        'tx-3': 'var(--tx3)',
        inv: 'var(--inv)',
        'inv-tx': 'var(--inv-tx)',
        'inv-tx-2': 'var(--inv-tx2)',
        accent: 'var(--ac)',
        'accent-h': 'var(--ac-h)',
        'accent-m': 'var(--ac-m)',
        'accent-on': 'var(--ac-on)',
        link: 'var(--link)',
      },
      borderRadius: {
        shell: '1.1rem',
        tile: '1.2rem',
        control: '0.75rem',
      },
      fontFamily: {
        sans: ['var(--sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        'page-title': 'var(--type-page-title-size)',
        'tile-label': 'var(--type-tile-label-size)',
        'tile-body': 'var(--type-tile-body-size)',
        'tile-lead': 'var(--type-tile-lead-size)',
        stat: 'var(--type-stat-size)',
        'list-row': 'var(--type-list-size)',
        meta: 'var(--type-meta-size)',
        'sidebar-row': 'var(--type-sidebar-row-size)',
      },
      boxShadow: {
        shell: '0 10px 30px var(--shadow)',
        panel: '0 30px 80px var(--shadow)',
      },
      spacing: {
        density: 'calc(0.6rem * var(--d, 1))',
      },
    },
  },
  plugins: [],
};