// Takes the pictures of the page: public/share.jpg for link previews, and the two in the README.
//
//   npm run build && npm start
//   node scripts/take-pictures.mjs http://localhost:3000
//
// It needs a browser: PLAYWRIGHT_MODULE and CHROME say where they are if they aren't installed here.

import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const site = process.argv[2] ?? "http://localhost:3000";
const to = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));

const playwright = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: process.getuid?.() === 0 ? ["--no-sandbox"] : [] });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: "light",
  reducedMotion: "reduce",
  locale: "en-CA",
  timezoneId: "America/Edmonton",
});
const page = await context.newPage();
// The wall and the sky go by the clock, so it's always the same winter afternoon.
await page.clock.setFixedTime(new Date("2026-12-27T15:30:00-07:00"));
await page.goto(site);

const show = async (selector) => {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
};

// ---- the README ----

await mkdir(to("docs"), { recursive: true });
const jpeg = { type: "jpeg", quality: 84, scale: "css" };
await page.waitForTimeout(900);
await page.screenshot({ path: to("docs/top.jpg"), ...jpeg });
await show("#seerah");
const road = await page.locator("#seerah").boundingBox();
await page.screenshot({ path: to("docs/road.jpg"), clip: { ...road, y: Math.ceil(road.y), height: Math.floor(road.height) - 1 }, ...jpeg });

// ---- the share picture: the heading over nine strips, each cut from its room ----

const SHARE = { width: 1200, height: 630 };
const [HEADING, BAND, NAMES] = [126, 56, 440];
// What is cut, and how high up as a share of its height. Without `at` all of it is pressed into the band. A strip
// that's narrower than the others keeps a margin on its right.
// The verses, the names of Allah and the hadith stay out, because nobody could read them at this size.
const CUTS = {
  "noor-guide": { of: ".thing", at: 0.42 },
  "tajweed-trainer": { of: ".at-1280 .note", at: 0.68, wide: 720, hide: ".at-1280 > use" },
  "salaat-widget": { of: ".sky canvas", hide: ".day, .next" },
  seerah: { of: ".thing", at: 0.41, wide: SHARE.width, hide: "> :not(.thing)" },
  asmaa: { of: ".sheet", at: 0.5, hide: ".sheet > :not(picture)" },
  "islam-extension": { of: ".book .head", wide: 397 },
  sukoon: { of: ".strip svg", hide: ".strip p, .strip text, .strip .tick" },
  maqra: { of: ".names", at: 0.1, wide: 720 },
  "quran-content": { of: "video", at: 0.165 },
};

const hidden = Object.entries(CUTS).flatMap(([id, { hide }]) => (hide ? hide.split(", ").map((part) => `#${id} ${part}`) : []));
await page.addStyleTag({ content: `${hidden.join(",")} { visibility: hidden }` });
await show("#sukoon");
await page.locator("#sukoon .button").click();
await show("#quran-content");
// Towards the end the sun has reached the canyon.
await page.locator("video").evaluate((video) => new Promise((done) => {
  video.addEventListener("loadeddata", () => (video.currentTime = 8.6), { once: true });
  video.addEventListener("seeked", done, { once: true });
  video.preload = "auto";
  video.load();
}));

const bands = [];
for (const [id, { of, at, wide: width = SHARE.width - NAMES }] of Object.entries(CUTS)) {
  await show(`#${id} ${of}`);
  const { box, name, paper, ink } = await page.evaluate(([room, of]) => {
    const boxes = [...document.querySelectorAll(`${room} ${of}`)].map((element) => element.getBoundingClientRect());
    const edge = (side, pick) => pick(...boxes.map((box) => box[side]));
    const [x, y, right] = [Math.max(edge("left", Math.min), 0), edge("top", Math.min), Math.min(edge("right", Math.max), innerWidth)];
    const { backgroundColor, color } = getComputedStyle(document.querySelector(room));
    const sign = document.querySelector(`${room} h2`).firstElementChild ?? document.querySelector(`${room} h2`);
    return { box: { x, y, width: right - x, height: edge("bottom", Math.max) - y }, name: sign.textContent, paper: backgroundColor, ink: color };
  }, [`#${id}`, of]);
  const height = at === undefined ? box.height : (box.width * BAND) / width;
  const png = await page.screenshot({ clip: { ...box, y: box.y + (at === undefined ? 0 : box.height * at - height / 2), height } });
  bands.push({ name, paper, ink, width, margin: width < SHARE.width - NAMES ? 40 : 0, picture: `data:image/png;base64,${png.toString("base64")}` });
}

await page.setViewportSize(SHARE);
await page.evaluate(([bands, HEADING, BAND]) => {
  scrollTo({ top: 0, behavior: "instant" });
  const title = document.querySelector("h1").textContent;
  document.querySelector(".page").innerHTML = `<div style="font: 500 26px/${BAND}px var(--kufam); background: #fff; color: #111">
    <p style="margin: 0; padding-inline: 40px; font-size: 56px; line-height: ${HEADING}px; white-space: nowrap">${title}</p>
    ${bands.map(({ name, paper, ink, width, margin, picture }) => `<div style="position: relative; height: ${BAND}px; background: ${paper}; color: ${ink}">
      <img src="${picture}" alt="" style="position: absolute; inset: 0 ${margin}px 0 auto; width: ${width}px; height: 100%; max-width: none">
      <span style="position: relative; padding-inline-start: 40px">${name}</span>
    </div>`).join("")}
  </div>`;
}, [bands, HEADING, BAND]);
await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
await page.screenshot({ path: to("public/share.jpg"), type: "jpeg", quality: 86, scale: "css" });
await browser.close();
