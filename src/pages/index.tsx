import type { PageConfig } from "next";
import Head from "next/head";
import { projects } from "@/data/projects";
import { Bottom } from "@/rooms/bottom";
import { Companion } from "@/rooms/companion";
import { Maqra } from "@/rooms/maqra";
import { NoorGuide } from "@/rooms/noor-guide";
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
  "islam-extension": Companion,
  sukoon: Sukoon,
  maqra: Maqra,
};

export default function Home() {
  return (
    <>
      <Head>
        <title>Abdalla Eldoumani’s Islamic projects</title>
      </Head>
      <Top />
      <main>
        {projects.map((project) => {
          const Thing = ROOMS[project.id as keyof typeof ROOMS];
          return Thing && <Thing key={project.id} project={project} />;
        })}
      </main>
      <Bottom />
      <script type="module" defer src="/js/browser/main.js" />
    </>
  );
}
