/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fdf6f0",
          100: "#faece0",
          200: "#f3d4ba",
          300: "#eab68d",
          400: "#df9259",
          500: "#d2773a",
          600: "#b85e2c",
          700: "#964828",
          800: "#793b25",
          900: "#623121",
        },
      },
      fontFamily: {
        sans: ["system-ui", "-apple-system", "PingFang SC", "Microsoft YaHei", "sans-serif"],
      },
    },
  },
  plugins: [],
};
