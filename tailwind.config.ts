import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0A1330',
          900: '#0A1330',
          800: '#132048',
          700: '#1D2F64',
        },
        mist: {
          DEFAULT: '#E1E8F0',
          50: '#F1F5F9',
          100: '#E1E8F0',
          200: '#CBD5E1',
        },
        page: '#F6F8FB',
        surface: '#FFFFFF',
        ink: '#1B2433',
        muted: '#667085',
        bronze: {
          DEFAULT: '#96691D',
          hover: '#7D5616',
          soft: '#FBF5EA',
        },
        success: {
          DEFAULT: '#2E7D32',
          soft: '#EDF7EE',
        },
        warning: {
          DEFAULT: '#B7791F',
          soft: '#FEF6E7',
        },
        danger: {
          DEFAULT: '#B42318',
          soft: '#FEF3F2',
        },
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        urdu: ['var(--font-urdu)', 'var(--font-sans)', 'serif'],
      },
      borderRadius: {
        DEFAULT: '6px',
        sm: '4px',
        md: '6px',
        lg: '8px',
      },
      spacing: {
        18: '4.5rem',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(10, 19, 48, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
