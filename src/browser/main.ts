// Fetches the script of a room when the reader is about a screen away from it.

const ROOMS: Record<string, () => Promise<{ start: (room: HTMLElement) => void }>> = {
  "noor-guide": () => import("./noor-guide.ts"),
  "tajweed-trainer": () => import("./tajweed-trainer.ts"),
  "salaat-widget": () => import("./salaat-widget.ts"),
  seerah: () => import("./seerah.ts"),
  asmaa: () => import("./asmaa.ts"),
  "islam-extension": () => import("./companion.ts"),
  sukoon: () => import("./sukoon.ts"),
  maqra: () => import("./maqra.ts"),
  "quran-content": () => import("./quran-content.ts"),
};

const near = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      near.unobserve(target);
      ROOMS[target.id]().then(({ start }) => start(target as HTMLElement));
    }
  },
  { rootMargin: "900px 0px" },
);

for (const id in ROOMS) {
  const room = document.getElementById(id);
  if (room) near.observe(room);
}
