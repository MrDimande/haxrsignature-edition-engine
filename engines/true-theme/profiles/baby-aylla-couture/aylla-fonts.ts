import localFont from "next/font/local";

const editorial = localFont({
  src: [
    { path: "../../../../app/fonts/playfair-display.woff2", weight: "400 700", style: "normal" },
    { path: "../../../../app/fonts/playfair-display-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-aylla-editorial",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  preload: false,
});

const calligraphy = localFont({
  src: "../../../../app/fonts/great-vibes.woff2",
  variable: "--font-aylla-calligraphy",
  weight: "400",
  display: "swap",
  preload: false,
});

const text = localFont({
  src: [
    { path: "../../../../app/fonts/montserrat.woff2", weight: "300 700", style: "normal" },
    { path: "../../../../app/fonts/montserrat-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-aylla-text",
  display: "swap",
  preload: false,
});

export const ayllaFontVariables = `${editorial.variable} ${calligraphy.variable} ${text.variable}`;
