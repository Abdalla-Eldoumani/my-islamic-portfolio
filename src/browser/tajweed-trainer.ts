import { play } from "./sound.ts";

export function start(room: HTMLElement): void {
  const verse = room.querySelector<HTMLElement>(".noted")!;
  const button = room.querySelector<HTMLButtonElement>(".button")!;
  const [says, saysPlaying] = [button.textContent!, button.dataset.saysPlaying!];
  const timing: [from: number, to: number][] = JSON.parse(verse.dataset.timing!);
  const parts = [...verse.querySelectorAll<SVGElement>("[data-word]")];
  let stop: (() => void) | null = null;
  let said = -1;

  const mark = (word: number) => {
    if (word === said) return;
    said = word;
    for (const part of parts) part.toggleAttribute("data-said", part.dataset.word === String(word));
  };

  button.addEventListener("click", () => {
    if (stop) return stop();
    button.textContent = saysPlaying;
    stop = play(verse.dataset.audio!, {
      onStart: () => verse.toggleAttribute("data-reciting", true),
      // A word stays marked until the next one begins.
      onTime: (at) => mark(timing.findLastIndex(([from]) => at * 1000 >= from)),
      onStop: (failed) => {
        stop = null;
        mark(-1);
        verse.removeAttribute("data-reciting");
        button.textContent = failed ? "It couldn’t be loaded. Try again" : says;
      },
    });
  });
}
