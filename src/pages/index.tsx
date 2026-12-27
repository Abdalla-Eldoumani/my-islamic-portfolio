import type { PageConfig } from "next";
import Head from "next/head";
import { projects } from "@/data/projects";
import { Asmaa } from "@/rooms/asmaa";
import { Bottom } from "@/rooms/bottom";
import { Companion } from "@/rooms/companion";
import { Maqra } from "@/rooms/maqra";
import { NoorGuide } from "@/rooms/noor-guide";
import { QuranContent } from "@/rooms/quran-content";
import { SalaatWidget } from "@/rooms/salaat-widget";
import { Seerah } from "@/rooms/seerah";
import { Sukoon } from "@/rooms/sukoon";
import { TajweedTrainer } from "@/rooms/tajweed-trainer";
import { Top } from "@/rooms/top";

// The page is finished HTML. Each room has a small script of its own (src/browser), and Next sends none.
export const config: PageConfig = { unstable_runtimeJS: false };

const ROOMS = {
  "noor-guide": NoorGuide,
  "tajweed-trainer": TajweedTrainer,
  "salaat-widget": SalaatWidget,
  seerah: Seerah,
  asmaa: Asmaa,
  "islam-extension": Companion,
  sukoon: Sukoon,
  maqra: Maqra,
  "quran-content": QuranContent,
};

const SITE = "https://my-islamic-portfolio.vercel.app";
const TITLE = "Abdalla Eldoumani’s Islamic projects";
const DESCRIPTION =
  "Nine free projects, each one working right on the page: first lessons in Islam, tajweed, the prayer times, the life of the Prophet ﷺ, the 99 names, a browser extension, an app that takes music out, an archive of recitations and verse videos.";

export default function Home() {
  return (
    <>
      <Head>
        <title>{TITLE}</title>
        <meta name="description" content={DESCRIPTION} />
        <link rel="canonical" href={`${SITE}/`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${SITE}/`} />
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
        <meta property="og:image" content={`${SITE}/share.jpg`} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="The heading over nine strips, one for each project: light on a wall, notes on the recitation, the day’s sky, the road from Makkah to Madinah, marbled paper, a page of hadith, a sound, the names of reciters and a canyon" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      <Top />
      <main>
        {projects.map((project) => {
          const Thing = ROOMS[project.id as keyof typeof ROOMS];
          return <Thing key={project.id} project={project} />;
        })}
      </main>
      <Bottom />
      <script type="module" defer src="/js/browser/main.js" />
    </>
  );
}
