import type { Config } from "tailwindcss";

// Tokens monocromáticos estritos do VISTRA (preto, branco e cinzas neutros).
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0A0A0A",
          900: "#141414",
          800: "#262626",
          700: "#404040",
          500: "#737373",
          300: "#D4D4D4",
          100: "#E5E5E5",
          50: "#FAFAFA",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
