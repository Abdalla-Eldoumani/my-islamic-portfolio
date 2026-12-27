import localFont from "next/font/local";

// Cut down to the letters the page uses by scripts/cut-fonts.py. Whose they are is in src/fonts/OFL.txt.

/** The signs, Latin and Arabic. */
export const kufam = localFont({ src: "../fonts/kufam.woff2", variable: "--kufam", weight: "500", display: "swap", adjustFontFallback: "Arial" });
/** What stands under them. It comes from the letters on road signs. */
export const overpass = localFont({ src: "../fonts/overpass.woff2", variable: "--overpass", weight: "400 500", display: "swap", adjustFontFallback: "Arial" });
export const honorific = localFont({ src: "../fonts/honorific.woff2", variable: "--honorific", display: "swap", adjustFontFallback: false });
/** The hadith at the bottom. */
export const deeds = localFont({ src: "../fonts/deeds.woff2", variable: "--deeds", display: "swap", preload: false, adjustFontFallback: false });

// Each room brings its project's letters, and they're fetched when the room is near.
export const amiri = localFont({ src: "../fonts/amiri.woff2", variable: "--amiri", display: "swap", preload: false, adjustFontFallback: false });
export const serif = localFont({
  src: [
    { path: "../fonts/serif.woff2", style: "normal" },
    { path: "../fonts/serif-italic.woff2", style: "italic" },
  ],
  variable: "--serif",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});
export const vazirmatn = localFont({ src: "../fonts/vazirmatn.woff2", variable: "--vazirmatn", weight: "400 600", display: "swap", preload: false, adjustFontFallback: "Arial" });
export const archivo = localFont({ src: "../fonts/archivo.woff2", variable: "--archivo", display: "swap", preload: false, adjustFontFallback: "Arial" });
