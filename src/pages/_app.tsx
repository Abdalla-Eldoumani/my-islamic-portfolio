import type { AppProps } from "next/app";
import { amiri, archivo, honorific, kufam, overpass, serif, vazirmatn } from "@/styles/fonts";
import "@/styles/page.css";
import "@/styles/rooms.css";

const letters = [kufam, overpass, honorific, amiri, serif, vazirmatn, archivo].map((font) => font.variable).join(" ");

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`page ${letters}`}>
      <Component {...pageProps} />
    </div>
  );
}
