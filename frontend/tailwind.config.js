// /** @type {import('tailwindcss').Config} */
// module.exports = {
//   content: [],
//   theme: {
//     extend: {},
//   },
//   plugins: [],
// }

/** @type {import('tailwindcss').Config} */
module.exports = {
  // Tailwind shu fayllardagi barcha className larni o'qiydi
  // va faqat ishlatilgan CSS klasslarini yaratadi (fayl hajmini kichraytiradi)
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}