/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        adc: {
          bg: "#F7F9FC",
          card: "#FFFFFF",
          primary: "#1677FF",
          primary2: "#2563EB",
          border: "#E5EAF2",
          text: "#111827",
          muted: "#667085",
          soft: "#EFF6FF",
        },
      },
      boxShadow: {
        soft: "0 10px 30px rgba(15, 23, 42, 0.06)",
        panel: "0 16px 40px rgba(15, 23, 42, 0.08)",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Microsoft YaHei",
          "Arial",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
