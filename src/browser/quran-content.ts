import { free, leave, take } from "./stage.ts";

export function start(room: HTMLElement): void {
  const video = room.querySelector("video")!;
  const button = room.querySelector<HTMLButtonElement>(".button")!;
  const [says, saysPlaying] = [button.textContent!, button.dataset.saysPlaying!];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let loud = false;
  let seen = false;

  video.controls = false;
  video.muted = true;
  video.loop = true;

  const rest = () => {
    video.pause();
    video.muted = true;
    video.loop = true;
    loud = false;
    button.textContent = says;
    leave(rest);
  };
  // Without the sound it runs by itself, while it's in the window and nothing else is going on.
  const run = () => {
    if (loud || !seen || calm.matches || !free()) return;
    take(rest);
    video.play().catch(rest);
  };
  const press = () => {
    if (loud) {
      rest();
      return run();
    }
    take(rest);
    loud = true;
    button.textContent = saysPlaying;
    video.muted = false;
    video.loop = false;
    video.currentTime = 0;
    video.play().catch(rest);
  };

  button.addEventListener("click", press);
  video.addEventListener("click", press);
  video.addEventListener("ended", () => {
    rest();
    run();
  });
  new IntersectionObserver(
    ([entry]) => {
      seen = entry.isIntersecting;
      if (seen) run();
      else if (!loud) rest();
    },
    { threshold: 0.4 },
  ).observe(video);
}
