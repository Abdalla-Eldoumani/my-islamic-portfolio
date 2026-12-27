import { HOURS, type Hour } from "../lib/hour.ts";

export function start(room: HTMLElement): void {
  const { dataset } = document.documentElement;
  const wall = room.querySelector<HTMLElement>(".wall")!;
  const slider = room.querySelector("input")!;
  const label = room.querySelector("label span")!;
  const parts = room.querySelectorAll(".hours p span");
  const walls = wall.querySelectorAll("img");
  const say = () => {
    walls.forEach((one, i) => one.toggleAttribute("data-now", i === slider.valueAsNumber));
    slider.setAttribute("aria-valuetext", parts[slider.valueAsNumber].textContent!);
  };

  slider.value = String(HOURS.indexOf(dataset.hour as Hour));
  say();

  // The other eight walls come when somebody reaches for the slider.
  for (const event of ["pointerenter", "pointerdown", "focus"]) {
    slider.addEventListener(event, () => wall.toggleAttribute("data-awake", true), { once: true });
  }
  slider.addEventListener("input", () => {
    dataset.hour = HOURS[slider.valueAsNumber];
    label.textContent = "Move it through the day.";
    say();
  });
}
