import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: { colors: { brand: "#174D78", teal: "#087D91", navy: "#152B3D" } },
  },
  plugins: [],
};
export default config;
