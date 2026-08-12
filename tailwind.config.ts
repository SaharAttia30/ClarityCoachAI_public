import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  theme: {
    fontFamily: {
      'sans': [
        'Inter',
        'ui-sans-serif',
        'system-ui',
        'sans-serif'
      ]
    },
    container: {
      center: true,
      padding: '2rem',
      screens: {
        '2xl': '1400px'
      }
    },
    extend: {
      colors: {
        brand: {
          blush: "#E0CFCF",          // Softer, slightly desaturated blush
          coral: "#8B735C",          // Deeper, richer brown-coral
          sand: "#F0E4D7",           // Warmer, slightly darker sand/beige
          clay: "#B89B8A",           // Muted, earthy clay brown
          rose: "#D4A7A7",           // Slightly deeper rose
          brown: "#4A3B3B",          // Darker, more profound brown
        },
        background: "#FFFFFF",    // Keep white
        surface: "#B89B8A",       // Aligned with new brand-clay
        accent: "#8B735C",        // Aligned with new brand-coral
        card: "#B89B8A",          // Aligned with new brand-clay
        muted: "#4A3B3B",         // Aligned with new brand-brown for secondary text
        border: "#E0CFCF",        // Aligned with new brand-blush for borders
      },
      keyframes: {
        'fade-in': {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "fade-in": "fade-in 0.5s cubic-bezier(0.39, 0.575, 0.565, 1) both"
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;