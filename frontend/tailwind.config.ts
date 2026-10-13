import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
      },
      colors: {
        brand: {
          50:  "#eff6ff",
          100: "#dbeafe",
          200: "#bfdbfe",
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
          800: "#1e40af",
          900: "#1e3a8a",
        },
      },
      animation: {
        "fade-in":       "fadeIn 0.25s ease-out",
        "slide-up":      "slideUp 0.3s ease-out",
        "slide-in-right":"slideInRight 0.3s ease-out",
        "pulse-slow":    "pulse 3s ease-in-out infinite",
        "spin-slow":     "spin 2s linear infinite",
        "bounce-subtle": "bounceSubtle 0.5s ease-out",
        "gauge-fill":    "gaugeFill 1s ease-out forwards",
        "scale-in":      "scaleIn 0.2s ease-out",
        "shimmer":       "shimmer 1.5s infinite",
      },
      keyframes: {
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%":   { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideInRight: {
          "0%":   { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        bounceSubtle: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%":       { transform: "translateY(-4px)" },
        },
        gaugeFill: {
          "0%":   { "stroke-dashoffset": "283" },
          "100%": { "stroke-dashoffset": "var(--gauge-offset)" },
        },
        scaleIn: {
          "0%":   { opacity: "0", transform: "scale(0.92)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "0%":   { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      boxShadow: {
        "card":     "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.08)",
        "card-md":  "0 4px 6px -1px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.08)",
        "card-lg":  "0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.08)",
        "brand":    "0 4px 14px 0 rgb(59 130 246 / 0.35)",
        "brand-lg": "0 8px 25px 0 rgb(59 130 246 / 0.4)",
        "critical": "0 4px 14px 0 rgb(220 38 38 / 0.3)",
      },
      backgroundImage: {
        "gradient-brand": "linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)",
        "gradient-hero":  "linear-gradient(135deg, #eff6ff 0%, #f5f3ff 50%, #eff6ff 100%)",
        "shimmer-gradient": "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.6) 50%, transparent 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
