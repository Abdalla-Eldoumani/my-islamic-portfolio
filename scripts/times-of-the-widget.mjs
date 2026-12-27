// Writes tests/times.json: what Salaat Widget's own calculator gives for every city it knows on three days, in
// minutes from midnight UTC of the day. tests/times.test.mjs holds the page's shorter version to it.
//
//   node --experimental-strip-types scripts/times-of-the-widget.mjs ../salaat-widget      after an npm install there

import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DAYS = ["2026-12-27", "2027-03-20", "2027-06-21"];
const widget = path.resolve(process.argv[2] ?? "../salaat-widget");

// The widget leaves .ts off its imports, as its bundler lets it.
registerHooks({
  resolve(name, context, next) {
    const file = name.startsWith(".") && context.parentURL && fileURLToPath(new URL(`${name}.ts`, context.parentURL));
    return file && existsSync(file) ? { url: pathToFileURL(file).href, format: "module-typescript", shortCircuit: true } : next(name, context);
  },
});
const load = (file) => import(pathToFileURL(path.join(widget, file)).href);
const { calculateDaySchedule } = await load("src/lib/prayer-calculator.ts");
const { suggestMethod } = await load("src/lib/location.ts");
const { CITIES } = await load("src/lib/cities.ts");

const cities = CITIES.map(({ name, countryCode, lat, lon }) => {
  const days = DAYS.map((day) => {
    const [year, month, date] = day.split("-").map(Number);
    const { prayers } = calculateDaySchedule(lat, lon, new Date(year, month - 1, date), suggestMethod(countryCode), "Shafi");
    const midnight = Date.UTC(year, month - 1, date);
    return prayers.map(({ time }) => (Number.isNaN(time.getTime()) ? null : Math.round((time.getTime() - midnight) / 60_000)));
  });
  return `    ${JSON.stringify([name, countryCode, days])}`;
});
const out = fileURLToPath(new URL("../tests/times.json", import.meta.url));
await writeFile(out, `{\n  "days": ${JSON.stringify(DAYS)},\n  "cities": [\n${cities.join(",\n")}\n  ]\n}\n`);
console.log(`${CITIES.length} cities on ${DAYS.length} days`);
