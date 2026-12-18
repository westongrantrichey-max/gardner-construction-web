/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0F14",
        slateDeep: "#111822",
        slateCard: "#161F2C",
        slateBorder: "#243042",
        amberForge: "#D99B26",
        amberGlow: "#F2B84B",
        steelText: "#94A3B8",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        architectural: "0 20px 50px -15px rgba(0, 0, 0, 0.55)",
      },
    },
  },
  plugins: [],
};
