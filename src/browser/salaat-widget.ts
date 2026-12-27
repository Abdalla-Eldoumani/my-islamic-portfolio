import { paintSky, quietWhite, skyColour } from "../lib/sky.ts";
import { dayStart, offsetOf, spread } from "../lib/strip.ts";
import { sunHeight } from "../lib/sun.ts";
import { PRAYERS, prayerTimes, type Times } from "../lib/times.ts";
import { leave, take } from "./stage.ts";

interface Place {
  lat: number;
  lon: number;
  zone: string;
  country: string;
}

interface Day {
  place: Place;
  start: number;
  end: number;
  times: Times;
  /** Tomorrow's Fajr. After Isha it's the next one. */
  fajr: number;
}

const MINUTE = 60_000;
/** Where a label stands on a day when the sun gives its prayer no time, as shares of the day. */
const USUAL = [0.22, 0.29, 0.52, 0.66, 0.78, 0.85];
const GLIDE = 500;

const placeOf = ({ value }: HTMLOptionElement): Place => {
  const [lat, lon, zone, country] = value.split(" ");
  return { lat: Number(lat), lon: Number(lon), zone, country };
};

/** The city the reader's zone is named after, or one in that zone, or one whose clock says nearly the same. */
function nearest(cities: HTMLOptionElement[]): HTMLOptionElement {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [area, name] = [zone.split("/")[0], zone.split("/").pop()!.replaceAll("_", " ")];
  const now = Date.now();
  const here = -new Date(now).getTimezoneOffset();
  const away = (city: HTMLOptionElement) => {
    const { zone: there } = placeOf(city);
    if (there === zone) return city.label === name ? -2 : -1;
    return Math.abs(offsetOf(now, there) / MINUTE - here) + (there.startsWith(area) ? 0 : 30);
  };
  return cities.map((city) => ({ city, away: away(city) })).reduce((a, b) => (b.away < a.away ? b : a)).city;
}

function dayIn(place: Place, now: number): Day {
  const { lat, lon, zone, country } = place;
  const there = new Date(now + offsetOf(now, zone));
  const [year, month, date] = [there.getUTCFullYear(), there.getUTCMonth() + 1, there.getUTCDate()];
  const next = new Date(Date.UTC(year, month - 1, date + 1));
  return {
    place,
    start: dayStart(year, month, date, zone),
    end: dayStart(year, month, date + 1, zone),
    times: prayerTimes(year, month, date, lat, lon, country),
    fajr: prayerTimes(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), lat, lon, country).fajr,
  };
}

/** Which prayer is next and how long until it, or for a minute the one that has just come in. */
function countdown({ times, fajr }: Day, now: number, names: string[]): [string, string] {
  const prayers = PRAYERS.map((id, i) => ({ id, time: times[id], name: names[i] })).filter(({ id, time }) => id !== "sunrise" && time);
  const arrived = prayers.find(({ time }) => now >= time && now < time + MINUTE);
  if (arrived) return ["It’s time for", arrived.name];
  const next = prayers.find(({ time }) => time > now) ?? { time: fajr, name: names[0] };
  if (!(next.time > now)) return ["", ""];
  const minutes = Math.floor((next.time - now) / MINUTE);
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  return [`${next.name} in`, minutes < 1 ? "<1m" : hours ? `${hours}h ${rest}m` : `${rest}m`];
}

export function start(room: HTMLElement): void {
  const sky = room.querySelector<HTMLElement>(".sky")!;
  const canvas = sky.querySelector("canvas")!;
  const strip = sky.querySelector<HTMLElement>(".day")!;
  const labels = [...strip.querySelectorAll("li")];
  const [first, second] = sky.querySelectorAll(".next span");
  const select = room.querySelector("select")!;
  const names = labels.map((label) => label.querySelector("span")!.textContent!);
  const upright = matchMedia("(max-width: 699px)");
  let day: Day;
  let shown: [lat: number, lon: number, start: number, end: number];

  // The strip's own measures: where midnight is, how long the day, and how deep the sky.
  const measure = () => {
    const [size, lead, length] = upright.matches
      ? [sky.offsetHeight, strip.offsetTop, strip.offsetHeight]
      : [sky.offsetWidth, strip.offsetLeft, strip.offsetWidth];
    const sunAt = (x: number) => {
      const [lat, lon, start, end] = shown;
      return sunHeight(start + Math.min(Math.max((x - lead) / length, 0), 1) * (end - start), lat, lon);
    };
    return { size, lead, length, sunAt };
  };

  const paint = () => {
    const { size, sunAt } = measure();
    // Half the size is plenty for something this soft.
    canvas.width = Math.round(sky.offsetWidth / 2);
    canvas.height = Math.round(sky.offsetHeight / 2);
    paintSky(canvas, (share) => sunAt(share * size), upright.matches);
    // The room around the strip has the colour that's overhead at midnight.
    const midnight = skyColour(sunAt(0), 90);
    room.style.setProperty("--paper", `rgb(${midnight.map(Math.round).join(" ")})`);
    room.style.setProperty("--soft", `rgb(255 255 255 / ${quietWhite(midnight).toFixed(2)})`);
  };

  const place = () => {
    const now = Date.now();
    const { start, end, times, place } = day;
    const { lead, length, sunAt } = measure();
    const share = (time: number) => Math.min(Math.max((time - start) / (end - start), 0), 1);
    const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: place.zone });

    const hours = PRAYERS.map((id) => times[id]);
    labels.forEach((label, i) => {
      const time = label.querySelector("time")!;
      const known = !Number.isNaN(hours[i]);
      // The sky says whether it's morning, so there's no AM or PM.
      time.textContent = known
        ? clock.formatToParts(hours[i]).filter(({ type }) => type === "hour" || type === "minute").map(({ value }) => value).join(":")
        : "--:--";
      if (known) time.dateTime = new Date(hours[i]).toISOString();
      label.toggleAttribute("data-unknown", !known);
    });

    const boxes = labels.map((label) => label.querySelector("div")!);
    const sizes = boxes.map((box) => (upright.matches ? box.offsetHeight : box.offsetWidth));
    const at = hours.map((time, i) => (Number.isNaN(time) ? USUAL[i] : share(time)));
    const lean = upright.matches ? 0 : 24;
    const middles = spread(at.map((x) => x * length), sizes, upright.matches ? 0 : 14, 0, length + lean, hours.map((time) => (time ? 1 : 0.01)));
    // Where the lowest line ends, in degrees over the horizon.
    const edge = upright.matches
      ? 1 - (boxes[0].offsetLeft + boxes[0].offsetWidth) / sky.offsetWidth
      : 1 - (boxes[0].offsetTop + boxes[0].offsetHeight) / sky.offsetHeight;

    labels.forEach((label, i) => {
      const passed = !(hours[i] > now);
      const middle = lead + middles[i];
      const sun = Math.max(...[-0.5, 0, 0.5].map((part) => sunAt(middle + part * sizes[i])));
      label.style.setProperty("--at", String(at[i]));
      label.style.setProperty("--shift", `${(middles[i] - at[i] * length).toFixed(1)}px`);
      label.style.setProperty("--solid", passed ? quietWhite(skyColour(sun, edge * 90)).toFixed(2) : "1");
      label.toggleAttribute("data-passed", passed);
    });
    strip.style.setProperty("--now", String(share(now)));
    [first.textContent, second.textContent] = countdown(day, now, names);
  };

  const rest = () => {
    sky.removeAttribute("data-gliding");
    leave(settle);
  };
  let frame = 0;
  // Stopped half way, the sky is at once where it was going.
  const settle = () => {
    cancelAnimationFrame(frame);
    shown = [day.place.lat, day.place.lon, day.start, day.end];
    paint();
    rest();
  };

  const go = (city: HTMLOptionElement, glide: boolean) => {
    day = dayIn(placeOf(city), Date.now());
    if (!glide || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      settle();
      return place();
    }
    take(settle);
    const [from, to] = [shown, [day.place.lat, day.place.lon, day.start, day.end]];
    const began = performance.now();
    const step = (time: number) => {
      const t = Math.min(Math.max((time - began) / GLIDE, 0), 1);
      const eased = t * t * (3 - 2 * t);
      shown = from.map((value, i) => value + (to[i] - value) * eased) as typeof shown;
      paint();
      if (t < 1) frame = requestAnimationFrame(step);
      else rest();
    };
    sky.toggleAttribute("data-gliding", true);
    frame = requestAnimationFrame(step);
    place();
  };

  const home = nearest([...select.options]);
  home.selected = true;
  go(home, false);
  sky.toggleAttribute("data-ready", true);

  select.addEventListener("change", () => {
    room.querySelector(".why")!.textContent = ".";
    go(select.selectedOptions[0], true);
  });

  new ResizeObserver(() => {
    paint();
    place();
  }).observe(sky);
  document.fonts.ready.then(place);

  // Once a minute the needle and the countdown move on, and after midnight the whole strip.
  const tick = () => {
    if (Date.now() >= day.end) go(select.selectedOptions[0], false);
    else place();
    setTimeout(tick, MINUTE - (Date.now() % MINUTE) + 50);
  };
  setTimeout(tick, MINUTE - (Date.now() % MINUTE) + 50);
  document.addEventListener("visibilitychange", () => document.hidden || place());
}
