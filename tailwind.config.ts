import type { Config } from 'tailwindcss';

/**
 * Palette mise à jour — noir + beige #D6C2AC (alignée avec maisongahfif.fr).
 *
 * On garde les mêmes noms (cream, gold, brown) pour ne pas avoir à changer
 * 50 composants. Seules les valeurs hex changent.
 */
const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // "cream" = fonds clairs (off-white et warm tones)
        cream: {
          DEFAULT: '#FAFAF8',  // fond principal off-white
          warm:    '#F2EBE0',  // sections douces
          deep:    '#E8DFD3',  // séparateurs, bordures
        },
        // "gold" = l'accent beige signature de Gahfif
        gold: {
          DEFAULT: '#D6C2AC',  // leur beige officiel
          light:   '#E8DBC9',
          dark:    '#A89479',
        },
        // "brown" = leur noir profond
        brown: {
          DEFAULT: '#1A1A1A',
          mid:     '#4A4A4A',
          soft:    '#8A8A8A',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
