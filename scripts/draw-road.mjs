// Draws the ground from Makkah to Madinah with Noor al-Seerah's own code and data, from a camera that has the sea
// on the left for the words. Writes the pictures to public/pieces/road and the stops to src/data/pieces/road.json.
//
//   node --experimental-strip-types scripts/draw-road.mjs ../seerah
//
// The drawing is WebGL, so it needs a browser: PLAYWRIGHT_MODULE and CHROME say where they are if they aren't
// installed here.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const seerah = path.resolve(process.argv[2] ?? "../seerah");
const PICTURES = fileURLToPath(new URL("../public/pieces/road/", import.meta.url));
const DATA = fileURLToPath(new URL("../src/data/pieces/road.json", import.meta.url));

// The whole picture, and the parts of it that a laptop's window and a phone show.
const [WIDTH, HEIGHT] = [2720, 720];
const PARTS = { 2720: [0, 1.5], 1520: [600, 1.5], 720: [1178, 1.5] };
const VIEW = { lon: 38.965, lat: 22.7, km: 915, turn: -14, tilt: 35.5 };
// Heights are drawn out as in the site's own view of this road, and the sun stands where it stands there.
const AS_ON_THE_SITE = 420;
const LIGHTS = { day: 17, night: -7 };
// Where a name stands beside its place, set by eye. The mosque of the first Friday is a pixel from Madinah.
const SIDES = {
  makkah: "left", thawr: "right", usfan: "right", amaj: "right", qudayd: "right", kharrar: "left", liqf: "right",
  mahaj: "left", ajrad: "left", tihin: "right", qahah: "left", rim: "right", quba: "right", madinah: "above",
};

const read = async (file) => JSON.parse(await readFile(path.join(seerah, file), "utf8"));
const { cameraFor, exaggeration, project } = await import(pathToFileURL(path.join(seerah, "src/ground/camera.ts")).href);
const { places, routes } = await read("data/places.json");
const heights = await read("src/ground/heights.json");

const camera = { ...cameraFor(VIEW, WIDTH / HEIGHT, WIDTH / HEIGHT), km: AS_ON_THE_SITE };
const spot = (id) => {
  const { x, y } = project(camera, places[id].lon, places[id].lat, (heights.places[id] - heights.poses.home) * exaggeration(AS_ON_THE_SITE));
  return [Math.round(x * WIDTH), Math.round(y * HEIGHT)];
};
// Ibn Ishaq's stops in his order, as far as their places are known.
const stops = routes.hijrah.stops
  .filter((id) => places[id].lat !== null)
  .map((id) => ({ name: SIDES[id] && places[id].name.en.split(/\s*[(,]/)[0], side: SIDES[id], at: spot(id) }));
await writeFile(DATA, `{\n  "width": ${WIDTH}, "height": ${HEIGHT},\n  "stops": [\n${stops.map((stop) => `    ${JSON.stringify(stop)}`).join(",\n")}\n  ]\n}\n`);
console.log(stops.map(({ name, at }) => `${name} ${at}`).join(", "));

const PAGE = `<canvas id="land"></canvas><script type="module">
import { createGround } from "/src/ground/draw.ts";
import { surface } from "/src/ground/surface.ts";
import { cameraFor } from "/src/ground/camera.ts";
const levels = await (await fetch("/src/ground/levels.json")).json();
const canvas = document.getElementById("land");
const ground = createGround(canvas);
window.draw = async (view, km, altitude, width, height, ids) => {
  Object.assign(canvas, { width, height });
  for (const id of ids) {
    if (ground.has(id)) continue;
    const zipped = await fetch("/public/ground/" + id + ".bin");
    const bytes = await new Response(zipped.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    ground.add(id, surface(levels[id], new Uint8Array(bytes)), -1e6);
  }
  const camera = { ...cameraFor(view, width / height, width / height), km };
  ground.draw({ camera, altitude, levels: ids, now: performance.now() + 1e6 });
  return canvas.toDataURL("image/png").split(",")[1];
};
</script>`;
const TYPES = { ".ts": "text/javascript", ".json": "application/json" };
const server = createServer(async ({ url }, answer) => {
  if (url === "/") return answer.writeHead(200, { "content-type": "text/html" }).end(PAGE);
  try {
    const file = path.join(seerah, path.normalize(url));
    const body = await readFile(file);
    const kind = path.extname(file);
    answer.writeHead(200, { "content-type": TYPES[kind] ?? "application/octet-stream" }).end(kind === ".ts" ? stripTypeScriptTypes(String(body)) : body);
  } catch {
    answer.writeHead(404).end();
  }
});
await new Promise((ready) => server.listen(0, "127.0.0.1", ready));

const playwright = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", ...(process.getuid?.() === 0 ? ["--no-sandbox"] : [])],
});
const page = await browser.newPage();
page.on("pageerror", (error) => console.error(String(error)));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => window.draw);

await mkdir(PICTURES, { recursive: true });
for (const [light, altitude] of Object.entries(LIGHTS)) {
  // Drawn at twice the size and brought down, so the edges are smooth.
  const png = Buffer.from(await page.evaluate((args) => window.draw(...args), [VIEW, AS_ON_THE_SITE, altitude, WIDTH * 2, HEIGHT * 2, ["wide", "hijaz"]]), "base64");
  // Along the upper edge the finer heights end, and it shows. There the picture goes out of focus.
  const far = 128;
  const shade = Buffer.from(`<svg width="${WIDTH * 2}" height="${far}"><linearGradient id="g" x2="0" y2="1"><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><path fill="url(#g)" d="M0 0h${WIDTH * 2}v${far}H0z"/></svg>`);
  const soft = await sharp(png).blur(7).extract({ left: 0, top: 0, width: WIDTH * 2, height: far }).ensureAlpha().composite([{ input: shade, blend: "dest-in" }]).png().toBuffer();
  const whole = await sharp(png).composite([{ input: soft, left: 0, top: 0 }]).removeAlpha().png().toBuffer();
  for (const [width, [left, scale]] of Object.entries(PARTS)) {
    const file = `${light}-${width}.avif`;
    const { size } = await sharp(whole)
      .extract({ left: left * 2, top: 0, width: width * 2, height: HEIGHT * 2 })
      .resize(Math.round(width * scale))
      // In the dark the steps between two greys show sooner.
      .avif({ quality: light === "night" ? 54 : 44, effort: 4 })
      .toFile(path.join(PICTURES, file));
    console.log(file, `${(size / 1000).toFixed(1)} kB`);
  }
}
await browser.close();
server.close();
