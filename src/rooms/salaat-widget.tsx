import type { CSSProperties } from "react";
import type { Project } from "@/data/projects";
import { CITIES } from "@/data/cities";
import { dayStart, spread } from "@/lib/strip";
import { PRAYERS, prayerTimes } from "@/lib/times";
import { Room } from "./room";

const NAMES = {
  fajr: ["Fajr", "الفجر"],
  sunrise: ["Sunrise", "الشروق"],
  dhuhr: ["Dhuhr", "الظهر"],
  asr: ["Asr", "العصر"],
  maghrib: ["Maghrib", "المغرب"],
  isha: ["Isha", "العشاء"],
};

// Without a script the strip can't know what day it is, so it shows this one. scripts/gather.mjs paints its sky.
const SHOWN = { city: "Makkah", year: 2026, month: 12, day: 27, says: "Makkah, 27 December" };

function shownDay() {
  const { lat, lon, zone, country } = CITIES.find(({ name }) => name === SHOWN.city)!;
  const { year, month, day } = SHOWN;
  const [start, end] = [dayStart(year, month, day, zone), dayStart(year, month, day + 1, zone)];
  const times = prayerTimes(year, month, day, lat, lon, country);
  const at = PRAYERS.map((id) => (times[id] - start) / (end - start));
  const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone });
  // Moved apart for the shortest strip this can be, once for a wide screen and once for a phone.
  const apart = (length: number, size: number) =>
    spread(at.map((x) => x * length), at.map(() => size), 0, 0, length).map((middle, i) => `${Math.round(middle - at[i] * length)}px`);
  const [wide, tall] = [apart(700, 58), apart(330, 30)];
  return PRAYERS.map((id, i) => ({ id, at: at[i], wide: wide[i], tall: tall[i], time: new Date(times[id]).toISOString(), clock: clock.format(times[id]) }));
}

export function SalaatWidget({ project }: { project: Project }) {
  return (
    <Room
      project={project}
      place="across"
      foot={
        <label className="city scripted">
          This is today in{" "}
          <span className="pick">
            <select autoComplete="off">
              {CITIES.map(({ name, country, lat, lon, zone }) => (
                <option key={name} value={[lat, lon, zone, country].join(" ")}>
                  {name}
                </option>
              ))}
            </select>
            <svg width="10" height="10" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 5.5l5 5 5-5" /></svg>
          </span>
          <span className="why">, because of your time zone.</span>
        </label>
      }
    >
      <div className="sky">
        <canvas aria-hidden="true" />
        <p className="next">
          <span>{SHOWN.says}</span>
          <span />
        </p>
        <div className="day">
          <noscript>
            <picture>
              <source media="(max-width: 699px)" srcSet="/pieces/sky/makkah-tall.avif" />
              <img src="/pieces/sky/makkah-wide.avif" alt="" />
            </picture>
          </noscript>
          <ol>
            {shownDay().map(({ id, at, wide, tall, time, clock }) => (
              <li key={id} style={{ "--at": at.toFixed(4), "--shift-wide": wide, "--shift-tall": tall } as CSSProperties}>
                <i aria-hidden="true" />
                <div>
                  <span>{NAMES[id][0]}</span>
                  <span lang="ar" dir="rtl">{NAMES[id][1]}</span>
                  <time dateTime={time}>{clock}</time>
                </div>
              </li>
            ))}
          </ol>
          <svg className="now scripted" viewBox="0 0 10 7" aria-hidden="true"><path d="M0 0h10L5 7z" /></svg>
        </div>
      </div>
    </Room>
  );
}
