import type { Page, Part } from "../lib/book.ts";
import { play } from "./sound.ts";

type Lang = "en" | "fr" | "ar";
type Kind = "hadith" | "dhikr";
interface Book {
  hadith: Record<Lang, Page>[];
  dhikr: Record<Lang, Page>[];
  words: Record<Lang, Record<"hadith" | "dhikr" | "nextHadith" | "nextDhikr" | "languageLabel" | "play" | "pause" | "resume", string>>;
  surah: { label: Record<Lang, string>; url: string };
}

const digits = (lang: Lang, value: number | string) => (lang === "ar" ? String(value).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]) : String(value));
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

// What follows sets a page the way the extension does (shared/popup/page.js).

function partNode(part: Part): Node | string {
  if (typeof part === "string") return part;
  const span = document.createElement("span");
  if ("ar" in part) Object.assign(span, { lang: "ar", dir: "rtl", textContent: part.ar });
  else if ("glued" in part) Object.assign(span, { className: "glued", textContent: part.glued });
  else Object.assign(span, { hidden: true, textContent: part.spare });
  return span;
}

function mark(note: number, lang: string): HTMLElement {
  const sup = document.createElement("sup");
  sup.className = "mark";
  sup.textContent = lang === "ar" ? `(${digits("ar", note)})` : String(note);
  return sup;
}

function lineElement({ kind, lang, note, parts }: Page["lines"][number]): HTMLElement {
  const p = document.createElement("p");
  p.className = `line-${kind}`;
  p.lang = lang;
  p.dir = lang === "ar" ? "rtl" : "ltr";
  p.append(...parts.map(partNode));
  p.classList.toggle("hangs", /^["“]/.test(p.textContent!));
  // The joiner keeps the mark on the line of the last word.
  if (note) p.append(lang === "ar" ? "\u00a0" : "\u2060", mark(note, lang));
  return p;
}

function noteElement({ label, url, after }: Page["notes"][number], number: number, lang: Lang): HTMLElement {
  const p = document.createElement("p");
  p.className = "note";
  const link = document.createElement("a");
  link.href = url;
  link.textContent = label;
  p.append(mark(number, lang), link, ...after.map((text) => (lang === "ar" ? "، " : ", ") + text));
  return p;
}

const FITS = 6;

export async function start(room: HTMLElement): Promise<void> {
  const book = room.querySelector<HTMLElement>(".book")!;
  const find = <T extends Element = HTMLElement>(selector: string) => book.querySelector<T>(selector)!;
  const [leaf, text, notes, line, button] = [find(".leaf"), find(".text"), find(".notes"), find(".line"), find(".play")];
  const [title, what, surah] = [find("h3"), find(".what"), find(".surah")];
  const [nextHadith, nextDhikr] = [find('[data-next="hadith"]'), find('[data-next="dhikr"]')];

  // A long text comes to rest with whole lines at the top and the bottom. The rule above the footnotes runs the
  // full width while there's more below.
  const settle = () => {
    text.style.height = "";
    const room = text.clientHeight;
    const end = text.scrollHeight;
    if (end > room) {
      const starts = ([...text.children] as HTMLElement[]).flatMap((p) => {
        const height = parseFloat(getComputedStyle(p).lineHeight);
        return Array.from({ length: Math.round(p.offsetHeight / height) }, (_, i) => p.offsetTop + i * height);
      });
      starts[0] = 0;
      const last = starts.find((y) => end - y <= room)!;
      const nearest = starts.reduce((a, b) => (Math.abs(b - text.scrollTop) < Math.abs(a - text.scrollTop) ? b : a));
      const top = Math.min(nearest, last);
      const bottom = top === last ? end : starts.findLast((y) => y <= top + room)!;
      text.style.height = `${bottom - top}px`;
      text.scrollTop = top;
    }
    leaf.toggleAttribute("data-more", end - text.scrollTop - text.clientHeight > 2);
  };

  // The text is as large as its page allows. A dhikr goes one size smaller when that saves it a line.
  const fit = () => {
    const dhikr = text.querySelector<HTMLElement>(".line-dhikr");
    const set = (step: number) => {
      text.dataset.fit = String(step);
      return dhikr ? Math.round(dhikr.offsetHeight / parseFloat(getComputedStyle(dhikr).lineHeight)) : 0;
    };
    text.style.height = "";
    text.style.setProperty("--bar", `${text.offsetWidth - text.clientWidth}px`);
    let step = 0;
    let lines = set(0);
    while (step < FITS - 1 && text.scrollHeight > text.clientHeight) lines = set(++step);
    if (step < FITS - 1 && set(step + 1) >= lines) set(step);
    settle();
  };

  // The text is measured to set its size, so its letters have to be there first.
  const letters = (font: string, style = "") => document.fonts.load(`${style} 17px ${getComputedStyle(book).getPropertyValue(font)}`);
  const [pages] = await Promise.all([
    fetch("/pieces/companion.json").then((answer) => answer.json() as Promise<Book>),
    letters("--serif"),
    letters("--serif", "italic"),
    letters("--honorific"),
  ]);
  const at: Record<Kind, number> = { hadith: 0, dhikr: -1 };
  let kind: Kind = "hadith";
  let lang: Lang = "en";
  // The Arabic ones are heavy, and most people never turn to a page that needs them.
  const arabic = () => (lang === "ar" || kind === "dhikr" ? letters("--amiri") : null);

  // A page turns towards the spine, which is on the left in English and on the right in Arabic.
  const turnAway = () => {
    if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const old = leaf.cloneNode(true) as HTMLElement;
    old.classList.add("turning");
    old.inert = true;
    leaf.append(old);
    old.firstElementChild!.scrollTop = text.scrollTop;
    const away = getComputedStyle(leaf).direction === "rtl" ? 90 : -90;
    old
      .animate(
        { transform: ["perspective(1600px) rotateY(0)", `perspective(1600px) rotateY(${away}deg)`] },
        { duration: 320, easing: "cubic-bezier(0.3, 0.5, 0.6, 1)", fill: "forwards" },
      )
      .finished.finally(() => old.remove());
  };

  const draw = () => {
    const page = pages[kind][at[kind]][lang];
    title.textContent = pages.words[lang][kind];
    text.replaceChildren(...page.lines.map(lineElement));
    notes.replaceChildren(...page.notes.map((note, i) => noteElement(note, i + 1, lang)));
    text.scrollTop = 0;
    fit();
  };

  const turnTo = async (next: Kind) => {
    kind = next;
    at[kind] = (at[kind] + 1) % pages[kind].length;
    await arabic();
    turnAway();
    draw();
  };
  nextHadith.addEventListener("click", () => turnTo("hadith"));
  nextDhikr.addEventListener("click", () => turnTo("dhikr"));

  let stop: (() => void) | null = null;
  let heard = 0;
  let length = 0;

  const label = () => {
    const words = pages.words[lang];
    button.toggleAttribute("data-playing", stop !== null);
    button.querySelector(".unseen")!.textContent = stop ? words.pause : heard ? `${words.resume} (${digits(lang, clock(heard))})` : words.play;
    what.textContent = stop && length ? digits(lang, `${clock(heard)} / ${clock(length)}`) : pages.surah.label[lang];
    surah.hidden = !stop;
    line.style.setProperty("--at", String(length ? heard / length : 0));
  };
  button.addEventListener("click", () => {
    if (stop) return stop();
    stop = play(pages.surah.url, {
      from: heard,
      onTime: (now, whole) => {
        if (Math.floor(now) === Math.floor(heard) && whole === length) return;
        [heard, length] = [now, whole];
        label();
      },
      onStop: (failed) => {
        stop = null;
        if (length && heard > length - 1) heard = 0;
        label();
        if (failed) what.textContent = "It couldn’t be loaded.";
      },
    });
    label();
  });

  const select = find<HTMLSelectElement>("select");
  select.addEventListener("change", async () => {
    lang = select.value as Lang;
    await arabic();
    book.lang = lang;
    book.dir = lang === "ar" ? "rtl" : "ltr";
    const words = pages.words[lang];
    nextHadith.textContent = words.nextHadith;
    nextDhikr.textContent = words.nextDhikr;
    book.querySelector(".pick .unseen")!.textContent = words.languageLabel;
    draw();
    label();
  });

  text.addEventListener("scrollend", settle);
  new ResizeObserver(fit).observe(book);
}
