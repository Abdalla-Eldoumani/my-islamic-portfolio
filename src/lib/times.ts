// The five prayers and sunrise for one day in one city, the way Salaat Widget works them out.
//
// The formulas are Meeus's, "Astronomical Algorithms", taken over from adhan-js (Copyright 2016 Batoul
// Apps, MIT licence) with the widget's fix for Asr. tests/times.test.mjs holds them to the widget's times.

export const PRAYERS = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"] as const;
export type Prayer = (typeof PRAYERS)[number];
/** Milliseconds. NaN where the sun gives no time that day. */
export type Times = Record<Prayer, number>;

interface Method {
  /** Degrees of the sun under the horizon. */
  fajr: number;
  isha: number;
  /** Minutes from Maghrib to Isha, where that takes the place of the angle. */
  after?: number;
  maghrib?: number;
  /** Minutes the authority itself adds. */
  add?: Partial<Record<Prayer, number>>;
  up?: boolean;
}

const METHODS = {
  world: { fajr: 18, isha: 17, add: { dhuhr: 1 } },
  egypt: { fajr: 19.5, isha: 17.5, add: { dhuhr: 1 } },
  karachi: { fajr: 18, isha: 18, add: { dhuhr: 1 } },
  makkah: { fajr: 18.5, isha: 0, after: 90 },
  dubai: { fajr: 18.2, isha: 18.2, add: { sunrise: -3, dhuhr: 3, asr: 3, maghrib: 3 } },
  america: { fajr: 15, isha: 15, add: { dhuhr: 1 } },
  kuwait: { fajr: 18, isha: 17.5 },
  qatar: { fajr: 18, isha: 0, after: 90 },
  singapore: { fajr: 20, isha: 18, add: { dhuhr: 1 }, up: true },
  tehran: { fajr: 17.7, isha: 14, maghrib: 4.5 },
  turkey: { fajr: 18, isha: 17, add: { sunrise: -7, dhuhr: 5, asr: 4, maghrib: 7 } },
} satisfies Record<string, Method>;

/** The method the widget suggests for a country, and the Muslim World League's anywhere else. */
const BY_COUNTRY: Record<string, keyof typeof METHODS> = {
  US: "america", CA: "america", SA: "makkah", EG: "egypt", PK: "karachi", IN: "karachi", BD: "karachi",
  TR: "turkey", IR: "tehran", AE: "dubai", SG: "singapore", MY: "singapore", KW: "kuwait", QA: "qatar",
};

const RAD = Math.PI / 180;
const HOUR = 3_600_000;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const turn = (d: number) => d - 360 * Math.floor(d / 360);

function sunAt(day: number) {
  const t = (day - 2451545) / 36525;
  const mean = turn(280.4664567 + 36000.76983 * t + 0.0003032 * t * t);
  const moon = turn(218.3165 + 481267.8813 * t);
  const node = turn(125.04452 - 1934.136261 * t + 0.0020708 * t * t + t ** 3 / 450000);
  const anomaly = turn(357.52911 + 35999.05029 * t - 0.0001537 * t * t);
  const centre =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * sin(anomaly) + (0.019993 - 0.000101 * t) * sin(2 * anomaly) + 0.000289 * sin(3 * anomaly);
  const wobble = 125.04 - 1934.136 * t;
  const longitude = turn(mean + centre - 0.00569 - 0.00478 * sin(wobble));
  const tilt = 23.439291 - 0.013004167 * t - 0.0000001639 * t * t + 0.0000005036 * t ** 3;
  const seen = tilt + 0.00256 * cos(wobble);
  const nodding = -17.2 * sin(node) - 1.32 * sin(2 * mean) - 0.23 * sin(2 * moon) + 0.21 * sin(2 * node);
  const leaning = 9.2 * cos(node) + 0.57 * cos(2 * mean) + 0.1 * cos(2 * moon) - 0.09 * cos(2 * node);
  return {
    declination: Math.asin(sin(seen) * sin(longitude)) / RAD,
    ascension: turn(Math.atan2(cos(seen) * sin(longitude), cos(longitude)) / RAD),
    sidereal:
      turn(280.46061837 + 360.98564736629 * (day - 2451545) + 0.000387933 * t * t - t ** 3 / 38710000) +
      (nodding / 3600) * cos(tilt + leaning / 3600),
  };
}

// Between three days, `n` days from the middle one.
const between = (before: number, now: number, after: number, n: number) => {
  const [a, b] = [now - before, after - now];
  return now + (n / 2) * (a + b + n * (b - a));
};
const betweenAngles = (before: number, now: number, after: number, n: number) => {
  const [a, b] = [turn(now - before), turn(after - now)];
  return now + (n / 2) * (a + b + n * (b - a));
};

/** What the sun does over one place on one UTC day. Every answer is in days from its midnight. */
function sunOver(latitude: number, longitude: number, midnight: number) {
  const day = midnight / 86_400_000 + 2440587.5;
  const [before, now, after] = [sunAt(day - 1), sunAt(day), sunAt(day + 1)];
  const declination = (n: number) => between(before.declination, now.declination, after.declination, n);
  const ascension = (n: number) => turn(betweenAngles(before.ascension, now.ascension, after.ascension, n));
  const sidereal = (n: number) => turn(now.sidereal + 360.985647 * n);

  const part = (n: number) => n - Math.floor(n);
  const rough = part((now.ascension - longitude - now.sidereal) / 360);
  // Near the date line the answer can belong to the day before or after.
  const expected = part((12 - longitude / 15) / 24);
  const noon = rough - expected > 0.5 ? rough - 1 : expected - rough > 0.5 ? rough + 1 : rough;

  // When the sun stands at a height, before or after midday.
  const at = (height: number, later: boolean) => {
    const away = Math.acos((sin(height) - sin(latitude) * sin(now.declination)) / (cos(latitude) * cos(now.declination))) / RAD / 360;
    const guess = later ? noon + away : noon - away;
    const angle = sidereal(guess) + longitude - ascension(guess);
    const delta = declination(guess);
    const found = Math.asin(sin(latitude) * sin(delta) + cos(latitude) * cos(delta) * cos(angle)) / RAD;
    return guess + (found - height) / (360 * cos(delta) * cos(latitude) * sin(angle));
  };

  // The shadow is as long as the thing plus its shadow at midday. That depends on where the sun stands at Asr
  // itself, which is most of a day after midnight UTC in the west of America, so it's worked out twice.
  const asr = () => {
    const height = (delta: number) => Math.atan(1 / (1 + Math.tan(Math.abs(latitude - delta) * RAD))) / RAD;
    const first = at(height(now.declination), true);
    const second = at(height(declination(first)), true);
    return Number.isNaN(second) ? first : second;
  };

  const off = turn(sidereal(noon) + longitude - ascension(noon) + 180) - 180;
  return { noon: noon - off / 360, at, asr };
}

const HORIZON = -50 / 60;

function inRamadan(midnight: number): boolean {
  return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { month: "numeric", timeZone: "UTC" }).format(midnight) === "9";
}

/** Times for a calendar day in a city. The month counts from 1. */
export function prayerTimes(year: number, month: number, day: number, latitude: number, longitude: number, country: string): Times {
  const method: Method = METHODS[BY_COUNTRY[country] ?? "world"];
  const midnight = Date.UTC(year, month - 1, day);
  // Whole seconds, as the library cuts them.
  const time = (days: number, from = midnight) => from + Math.floor(days * 86_400 + 1e-6) * 1000;

  const today = sunOver(latitude, longitude, midnight);
  const tomorrow = midnight + 24 * HOUR;
  const sunrise = time(today.at(HORIZON, false));
  const sunset = time(today.at(HORIZON, true));
  const night = time(sunOver(latitude, longitude, tomorrow).at(HORIZON, false), tomorrow) - sunset;

  // Far from the equator the twilight can last all night, so Fajr and Isha stay within a part of it.
  const most = night / (Math.abs(latitude) > 48 ? 7 : 2);
  const dawn = time(today.at(-method.fajr, false));
  const dusk = time(today.at(-method.isha, true));
  const fajr = dawn >= sunrise - most ? dawn : sunrise - most;
  const ramadan = method === METHODS.makkah && inRamadan(midnight) ? 30 : 0;
  const isha = method.after ? sunset + (method.after + ramadan) * 60_000 : dusk <= sunset + most ? dusk : sunset + most;
  const late = method.maghrib ? time(today.at(-method.maghrib, true)) : NaN;

  const exact: Times = {
    fajr,
    sunrise,
    dhuhr: time(today.noon),
    asr: time(today.asr()),
    maghrib: late > sunset && late < isha ? late : sunset,
    isha,
  };
  const whole = (name: Prayer) => {
    const added = Math.floor(exact[name] / 1000) * 1000 + (method.add?.[name] ?? 0) * 60_000;
    const seconds = (added / 1000) % 60;
    return added + (method.up || seconds >= 30 ? 60 - seconds : -seconds) * 1000;
  };
  return { fajr: whole("fajr"), sunrise: whole("sunrise"), dhuhr: whole("dhuhr"), asr: whole("asr"), maghrib: whole("maghrib"), isha: whole("isha") };
}
