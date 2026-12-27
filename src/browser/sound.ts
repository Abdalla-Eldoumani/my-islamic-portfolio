import { leave, take } from "./stage.ts";

interface Listener {
  /** Seconds in, where it was left the last time. */
  from?: number;
  /** Called many times a second while it plays, with the seconds that have passed and the length. */
  onTime?: (at: number, length: number) => void;
  onStart?: () => void;
  /** When it's over, stopped, or couldn't be played. */
  onStop: (failed: boolean) => void;
}

/** Plays a recording and gives back the function that stops it. Anything else that was playing stops first. */
export function play(url: string, { from = 0, onTime, onStart, onStop }: Listener): () => void {
  const audio = new Audio(url);
  audio.currentTime = from;
  let over = false;
  const end = (failed: boolean) => {
    if (over) return;
    over = true;
    audio.pause();
    audio.removeAttribute("src");
    leave(stop);
    onStop(failed);
  };
  const stop = () => end(false);
  const tick = () => {
    if (over) return;
    onTime?.(audio.currentTime, audio.duration || 0);
    requestAnimationFrame(tick);
  };

  take(stop);
  audio.addEventListener("ended", stop);
  audio.addEventListener("error", () => end(true));
  audio.play().then(
    () => {
      if (over) return;
      onStart?.();
      tick();
    },
    () => end(true),
  );
  return stop;
}
