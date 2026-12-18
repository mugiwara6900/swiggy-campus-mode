import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        swiggy: {
          orange: "#FC8019",
          "orange-dark": "#E56B08",
          "orange-light": "#FFF3E8",
          ink: "#1C1F26",
          "ink-muted": "#535665",
          cream: "#FFF9F5",
          surface: "#FFFFFF",
          border: "#EBE6E1",
          green: "#1BA672",
          "green-light": "#E8F8F1",
          amber: "#F59E0B",
          "amber-light": "#FEF3C7",
          cold: "#3B82F6",
          "cold-light": "#EFF6FF",
          danger: "#DC2626",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(28, 31, 38, 0.05), 0 4px 14px rgba(28, 31, 38, 0.04)",
        "card-hover": "0 4px 12px rgba(28, 31, 38, 0.08), 0 12px 28px rgba(252, 128, 25, 0.08)",
        "orange-glow": "0 8px 24px -4px rgba(252, 128, 25, 0.35)",
      },
      keyframes: {
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.4", transform: "scale(1.35)" },
        },
        "slide-in-right": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "pulse-dot": "pulse-dot 1.8s ease-in-out infinite",
        "slide-in-right": "slide-in-right 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        "fade-up": "fade-up 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
        shimmer: "shimmer 2.5s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
