/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#07090D",
        obsidianSoft: "#0C1017",
        slateDeep: "#101620",
        slateCard: "#141B27",
        slateBorder: "#232D3E",
        bronze: "#B48342",
        champagne: "#E5C48D",
        alabaster: "#F4EFE6",
        alabasterMuted: "#C2B9AC",
        amberForge: "#C89546",
        amberGlow: "#E5C48D",
        steelText: "#9AA5B4",
      },
      fontFamily: {
        serif: ["Cormorant Garamond", "Georgia", "Cambria", "serif"],
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        architectural: "0 24px 64px -18px rgba(0, 0, 0, 0.72)",
        studio: "0 30px 90px -24px rgba(0, 0, 0, 0.85), inset 0 1px 0 0 rgba(229, 196, 141, 0.14)",
      },
    },
  },
  plugins: [],
};
