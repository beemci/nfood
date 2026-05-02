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
        vert: "#1B8E3C",
        "vert-dark": "#156b2d",
        "vert-light": "#e8f5ed",
        noir: "#111111",
        or: "#F4C430",
        "or-light": "#fdf3d0",
        fond: "#F1EFE8",
      },
      fontFamily: {
        sans: ["Inter", "Poppins", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
