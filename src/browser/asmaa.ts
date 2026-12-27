interface Name {
  number: number;
  arabic: string;
  latin: string;
  meaning: string;
  ref: string;
  url: string;
  paper: string;
  width: number;
  d: string;
}

const picture = (name: Name) => `/pieces/sheets/${name.number}-${matchMedia("(max-width: 599px)").matches ? 900 : 1200}.avif`;

export function start(room: HTMLElement): void {
  const sheet = room.querySelector<HTMLElement>(".sheet")!;
  const button = room.querySelector<HTMLButtonElement>(".button")!;
  const [latin, meaning] = room.querySelectorAll(".name span");
  const source = room.querySelector<HTMLAnchorElement>(".name a")!;
  const arabic = sheet.querySelector(".unseen")!;
  let names: Promise<Name[]> | null = null;
  let shown = 0;
  let asked = 0;

  // The next sheet is fetched when somebody reaches for it, so that it's there when they press.
  const ahead = async (i: number) => {
    names ??= fetch("/pieces/asmaa.json").then(async (answer) => (await answer.json()).names);
    const all = await names;
    const name = all[i % all.length];
    const paper = new Image();
    paper.alt = "";
    paper.src = picture(name);
    await paper.decode();
    return { name, paper };
  };

  const next = async () => {
    const own = ++asked;
    const { name, paper } = await ahead(++shown);
    // Somebody pressed again in the meantime.
    if (own !== asked) return;
    sheet.querySelector("picture")!.replaceChildren(paper);
    sheet.style.setProperty("--dyed", name.paper);
    const path = sheet.querySelector("path")!;
    path.setAttribute("d", name.d);
    path.setAttribute("transform", `translate(${(3150 - name.width) / 2} 1538)`);
    arabic.textContent = name.arabic;
    latin.textContent = name.latin;
    meaning.textContent = name.meaning;
    source.href = name.url;
    source.textContent = `The Qur’an ${name.ref}`;
    ahead(shown + 1).catch(() => {});
  };

  button.addEventListener("pointerenter", () => ahead(shown + 1).catch(() => {}), { once: true });
  button.addEventListener("focus", () => ahead(shown + 1).catch(() => {}), { once: true });
  button.addEventListener("click", next);
  // The sheet itself can be pressed too.
  sheet.addEventListener("click", next);
}
