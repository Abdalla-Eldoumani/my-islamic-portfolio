export function start(room: HTMLElement): void {
  const strip = room.querySelector<HTMLElement>(".strip")!;
  const button = room.querySelector<HTMLButtonElement>(".button")!;
  const kept = strip.querySelector<HTMLElement>(".kept")!;
  const [take, put] = [button.textContent!, button.dataset.saysOut!];
  const [alone, both] = [kept.textContent!, "Voice and music"];

  const set = (out: boolean) => {
    strip.dataset.music = out ? "out" : "in";
    button.textContent = out ? put : take;
    kept.textContent = out ? alone : both;
  };
  button.addEventListener("click", () => set(strip.dataset.music === "in"));
  // Without a script the strip is as the app leaves it. With one it starts as the recording was.
  set(false);
}
