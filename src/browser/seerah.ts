import { leave, take } from "./stage.ts";

/** How fast the road is followed, in units of the picture per millisecond, and how long it rests at a stop. */
const SPEED = 0.18;
const REST = 260;

export function start(room: HTMLElement): void {
  const stage = room.querySelector<HTMLElement>(".stage")!;
  const line = stage.querySelector("polyline")!;
  const button = room.querySelector<HTMLButtonElement>(".button")!;
  const [says, saysPlaying] = [button.textContent!, button.dataset.saysPlaying!];
  const whole = line.getAttribute("points")!;
  const points = whole.split(" ").map((point) => point.split(",").map(Number));
  const names = [...stage.querySelectorAll("li")];

  // When each stop is reached.
  const times = points.reduce<number[]>((all, [x, y], i) => {
    if (!i) return [0];
    const [fromX, fromY] = points[i - 1];
    return [...all, all[i - 1] + REST + Math.hypot(x - fromX, y - fromY) / SPEED];
  }, []);
  let frame = 0;
  let following = false;

  const stop = () => {
    cancelAnimationFrame(frame);
    following = false;
    leave(stop);
    line.setAttribute("points", whole);
    stage.removeAttribute("data-following");
    button.textContent = says;
  };

  button.addEventListener("click", () => {
    if (following) return stop();
    take(stop);
    following = true;
    button.textContent = saysPlaying;
    const steps = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();

    const step = (now: number) => {
      const time = Math.max(now - began, 0);
      const last = times.findLastIndex((at) => at <= time);
      if (last === points.length - 1) return stop();
      const [from, to] = [points[last], points[last + 1]];
      const part = Math.max(time - times[last] - REST, 0) / (times[last + 1] - times[last] - REST);
      const here = steps ? from : from.map((value, i) => value + (to[i] - value) * part);
      line.setAttribute("points", [...points.slice(0, last + 1), here].map((point) => point.join()).join(" "));
      for (const name of names) name.toggleAttribute("data-reached", Number(name.dataset.stop) <= last);
      stage.toggleAttribute("data-following", true);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  });
}
