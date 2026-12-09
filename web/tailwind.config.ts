import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: "var(--color-brand-primary)",
        navyDark: "var(--color-brand-primary-dark)",
        navyLight: "var(--color-brand-primary-light)",
        gold: "var(--color-brand-accent)",
        goldLight: "var(--color-brand-accent-light)",
        goldMuted: "var(--color-brand-accent-muted)",
        parchment: "var(--color-surface-background)",
        elevated: "var(--color-surface-elevated)",
        borderWarm: "var(--color-surface-border)",
        liveRed: "var(--color-semantic-live)",
      },
      fontFamily: {
        display: ["var(--font-display)"],
        sans: ["var(--font-body)"],
      },
    },
  },
  plugins: [],
};

export default config;
