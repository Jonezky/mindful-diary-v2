import { createSystem, defaultConfig } from '@chakra-ui/react'

const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      colors: {
        sage: {
          50: { value: '#f0f7f4' },
          100: { value: '#dceee6' },
          200: { value: '#c2e2d3' },
          300: { value: '#9fd1b8' },
          400: { value: '#75b899' },
          500: { value: '#5a9d7a' },
          600: { value: '#478062' },
          700: { value: '#3a6650' },
          800: { value: '#315242' },
          900: { value: '#2a4538' },
        },
        mint: {
          50: { value: '#f0fdf7' },
          100: { value: '#dcfce9' },
          200: { value: '#bbf7d3' },
          300: { value: '#86efb0' },
          400: { value: '#4ade84' },
          500: { value: '#22c55e' },
          600: { value: '#16a34a' },
          700: { value: '#15803d' },
          800: { value: '#166534' },
          900: { value: '#14532d' },
        },
        forest: {
          50: { value: '#f6faf8' },
          100: { value: '#e8f3ed' },
          200: { value: '#d1e7db' },
          300: { value: '#a8d0bb' },
          400: { value: '#7ab395' },
          500: { value: '#5a9374' },
          600: { value: '#47775d' },
          700: { value: '#3a5f4c' },
          800: { value: '#324e40' },
          900: { value: '#2b4237' },
        },
      },
      fonts: {
        body: {
          value: '"Inter", "Segoe UI", system-ui, sans-serif',
        },
        heading: {
          value: '"Inter", "Segoe UI", system-ui, sans-serif',
        },
      },
      radii: {
        soft: { value: '18px' },
      },
      shadows: {
        soft: { value: '0 8px 20px rgba(58, 111, 76, 0.08)' },
      },
    },
  },
  globalCss: {
    '*': {
      boxSizing: 'border-box',
    },
    'html, body': {
      minHeight: '100%',
      backgroundColor: 'sage.50',
      color: 'forest.900',
    },
    body: {
      fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
      margin: 0,
    },
    '#root': {
      minHeight: '100%',
    },
  },
})

export default system
