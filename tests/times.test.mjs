import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { CITIES } from "../src/data/cities.ts";
import { PRAYERS, prayerTimes } from "../src/lib/times.ts";
import { dayStart, spread } from "../src/lib/strip.ts";

const widget = JSON.parse(await readFile(new URL("times.json", import.meta.url), "utf8"));

test("every city has the times Salaat Widget gives it", () => {
  assert.equal(widget.cities.length, CITIES.length);
  for (const [name, country, days] of widget.cities) {
    // The page sets the apostrophe in Sana’a.
    const city = CITIES.find((one) => one.name.replace("’", "'") === name && one.country === country);
    assert.ok(city, `the page doesn't know ${name}`);
    days.forEach((minutes, i) => {
      const [year, month, day] = widget.days[i].split("-").map(Number);
      const times = prayerTimes(year, month, day, city.lat, city.lon, country);
      const ours = PRAYERS.map((id) => (Number.isNaN(times[id]) ? null : (times[id] - Date.UTC(year, month - 1, day)) / 60_000));
      assert.deepEqual(ours, minutes, `${name} on ${widget.days[i]}`);
    });
  }
});

test("the times come one after the other", () => {
  for (const { name, lat, lon, country } of CITIES) {
    const times = prayerTimes(2026, 12, 27, lat, lon, country);
    const known = PRAYERS.map((id) => times[id]).filter((time) => !Number.isNaN(time));
    assert.deepEqual(known, known.toSorted((a, b) => a - b), name);
  }
});

test("a day on the strip is as long as it is on the city's clock", () => {
  const hours = (year, month, day, zone) => (dayStart(year, month, day + 1, zone) - dayStart(year, month, day, zone)) / 3_600_000;
  assert.equal(hours(2026, 12, 31, "Asia/Riyadh"), 24);
  assert.equal(hours(2027, 3, 28, "Europe/London"), 23);
  assert.equal(hours(2026, 10, 25, "Europe/London"), 25);
});

test("labels that crowd are moved apart and stay in order", () => {
  const middles = spread([10, 12, 14, 200], [40, 40, 40, 40], 10, 0, 300);
  for (let i = 1; i < middles.length; i += 1) assert.ok(middles[i] - middles[i - 1] >= 50 - 1e-9);
  assert.ok(middles[0] >= 20);
  assert.equal(middles[3], 200);
});
