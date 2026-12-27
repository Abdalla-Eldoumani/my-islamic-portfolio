import { play } from "./sound.ts";

export function start(room: HTMLElement): void {
  let stop: (() => void) | null = null;
  let playing: HTMLElement | null = null;

  for (const name of room.querySelectorAll<HTMLAnchorElement>(".names a")) {
    // With a script the name plays here instead of opening the file.
    name.setAttribute("role", "button");
    name.setAttribute("aria-pressed", "false");

    const press = (event: Event) => {
      event.preventDefault();
      const again = playing === name;
      stop?.();
      if (again) return;
      playing = name;
      name.dataset.state = "coming";
      name.setAttribute("aria-pressed", "true");
      stop = play(name.href, {
        onStart: () => (name.dataset.state = "playing"),
        onStop: (failed) => {
          delete name.dataset.state;
          name.setAttribute("aria-pressed", "false");
          name.title = failed ? "This recording couldn’t be loaded" : "";
          stop = playing = null;
        },
      });
    };
    name.addEventListener("click", press);
    name.addEventListener("keydown", (event) => event.key === " " && press(event));
  }
}
