import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#12151f", // deep near-black slate — the "midnight" base
        slate: {
          850: "#1b2030",
          925: "#0d1017",
        },
        chalk: "#f4f6fb", // cool paper, deliberately not warm cream
        grape: {
          DEFAULT: "#7c5cff", // signature electric violet
          soft: "#a48bff",
          deep: "#5a3fd6",
        },
        signal: "#ffd23f", // highlighter accent for streaks / emphasis
        mint: "#38e8b0", // "correct / completed" cue
        coral: "#ff6b6b", // "downvote / warning" cue
      },
      fontFamily: {
        display: ['"Space Grotesk"', "ui-sans-serif", "system-ui", "sans-serif"],
        body: ['"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 12px 40px -12px rgba(0,0,0,0.6)",
        glow: "0 0 0 1px rgba(124,92,255,0.4), 0 8px 30px -6px rgba(124,92,255,0.35)",
      },
      perspective: {
        "1000": "1000px",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.35s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
