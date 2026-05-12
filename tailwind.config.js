/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        brand: {
          50: "#f0f4ff",
          100: "#e0eaff",
          200: "#c7d9fe",
          400: "#7fa8fc",
          500: "#4f7ef8",
          600: "#2d5eea",
          700: "#1e48c8",
          800: "#1a3a9e",
          900: "#0f2266",
        },
        slate: {
          850: "#0f172a",
          950: "#020817",
        },
      },
    },
  },
  plugins: [],
};
