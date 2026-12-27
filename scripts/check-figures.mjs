// Compares what the page says with the projects' own files on GitHub, and its religious text with the places that
// text comes from. Exits 1 when something is no longer the same.
//
//   npm run figures
//   npm run figures -- ..      read clones beside this one instead

import { readFile } from "node:fs/promises";
import path from "node:path";
import { projects } from "../src/data/projects.ts";
import { CITIES } from "../src/data/cities.ts";

const clones = process.argv[2];

async function get(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

const read = (repo, file) =>
  clones ? readFile(path.join(clones, repo, file), "utf8") : get(`https://raw.githubusercontent.com/Abdalla-Eldoumani/${repo}/HEAD/${file}`);
const json = async (repo, file) => JSON.parse(await read(repo, file));
const own = async (file) => JSON.parse(await readFile(new URL(`../${file}`, import.meta.url), "utf8"));

const count = (text, pattern) => text.match(pattern)?.length ?? 0;
const sum = (list, value) => list.reduce((total, item) => total + value(item), 0);
const n = (value) => value.toLocaleString("en-US");
const word = (value) => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][value] ?? String(value);

// What nobody can count, the project's docs have to say.
async function quoted(repo, file, inDocs, onPage) {
  return (await read(repo, file)).includes(inDocs) ? onPage : `${onPage} (gone from ${file})`;
}

let checked = 0;
let wrong = 0;
function check(right, complaint) {
  checked += 1;
  if (right) return;
  wrong += 1;
  console.error(complaint);
}

// ---- the figures: each project gives the words its room has to contain ----

const ROOMS = {
  "noor-guide": async (repo) => {
    const { modules } = await json(repo, "src/data/content/learning-path.json");
    return [
      `${sum(modules, (m) => m.lessons.length)} in ${word(modules.length)} parts`,
      await quoted(repo, "README.md", "all 115 were compared with books of fiqh", "115 rulings were compared with books of fiqh"),
      await quoted(repo, "README.md", "No scholar has reviewed the rulings", "No scholar has reviewed them yet"),
    ];
  },
  "tajweed-trainer": async (repo) => {
    const pool = await read(repo, "src/lib/question-pool.ts");
    const files = [...pool.matchAll(/"@\/(data\/questions\/[\w-]+)"/g)].map((match) => match[1]);
    const texts = await Promise.all(files.map((file) => read(repo, `src/${file}.ts`)));
    return [
      await quoted(repo, "README.md", "604 pages", "604 pages"),
      `${word(files.length)} lessons`,
      `${sum(texts, (text) => count(text, /^ {4}id: "/gm))} questions`,
      `${count(await read(repo, "src/lib/reciters.ts"), /\{ id: "/g)} reciters`,
    ];
  },
  "salaat-widget": async (repo) => [
    await quoted(repo, "src/lib/prayer-calculator.test.ts", "AlAdhan timetable", "compared with AlAdhan’s timetable"),
    await quoted(repo, "README.md", "two astronomy libraries", "Asr with two astronomy libraries"),
  ],
  seerah: async (repo) => {
    const eras = await Promise.all(
      ["pre-prophethood", "meccan-era", "medinan-era"].map(async (era) => (await json(repo, `data/events/${era}.json`)).events),
    );
    return [`${eras.flat().length} events`, await quoted(repo, "README.md", "No scholar has reviewed", "No scholar has reviewed it yet")];
  },
  // The numbers in the first column, because a name's partner has one too.
  asmaa: async (repo) => [
    `${count(await read(repo, "names.js"), /^ {8}number: /gm)} names`,
    await quoted(repo, "README.md", "at-Tirmidhi 3507", "at-Tirmidhi 3507"),
  ],
  "islam-extension": async (repo) => [`${count(await read(repo, "shared/dhikr.js"), /^\s*arabic: /gm)} adhkar`],
  sukoon: async (repo) => {
    const credits = await read(repo, "README.md");
    return ["Kimberley Jensen", "Ultimate Vocal Remover"].filter((name) => credits.includes(name));
  },
  maqra: async (repo) => {
    const { reciters } = await json(repo, "manifests/reciters.json");
    const people = new Set(reciters.filter((set) => set.kind === "recitation" && set.language === "ar").map((set) => set.reciter_key));
    const listed = (await read(repo, "manifests/wrong-files.csv")).trim().split("\n").length - 1;
    return [`${people.size} reciters`, await quoted(repo, "README.md", "499,631 files", "499,631 files"), `${listed} wrong ones`];
  },
  "quran-content": async (repo) => {
    const passages = await json(repo, "verses.json");
    const ayahs = new Set();
    for (const p of passages) for (let a = p.ayah; a <= p.ayah_end; a += 1) ayahs.add(`${p.surah}:${a}`);
    return [`${n(ayahs.size)} ayahs, in ${n(passages.length)} passages`];
  },
};

for (const { id, says, sources } of projects) {
  const room = `${says} ${sources}`;
  for (const words of await ROOMS[id](id)) check(room.includes(words), `${id}: the page doesn't say "${words}"`);
}

// ---- the religious text ----------------------------------------------------

const VERSES = [
  ["1:1", (await own("src/data/pieces/basmala.json")).text],
  ["71:15", (await own("src/data/pieces/tajweed.json")).text, (await own("src/data/pieces/tajweed.json")).english],
  ["73:4", (await own("src/data/pieces/maqra.json")).text, (await own("src/data/pieces/maqra.json")).english],
  ["94:5 94:6", (await own("src/data/pieces/video.json")).text, (await own("src/data/pieces/video.json")).english],
];
for (const [keys, arabic, english] of VERSES) {
  const verses = await Promise.all(
    keys.split(" ").map(async (key) => JSON.parse(await get(`https://api.quran.com/api/v4/verses/by_key/${key}?fields=text_qpc_hafs&translations=20`)).verse),
  );
  const text = verses.map((verse) => verse.text_qpc_hafs).join(" ");
  // The basmala stands at the top without the number of its verse.
  check(arabic === (keys === "1:1" ? text.replace(/\s+[\u0660-\u0669]+$/, "") : text), `${keys}: the Arabic isn't quran.com's`);
  if (!english) continue;
  const saheeh = verses.map((verse) => verse.translations[0].text.replace(/<sup.*?<\/sup>/g, "")).join(" ");
  check(english === saheeh, `${keys}: the English isn't Saheeh International's`);
}

const plain = (part) => (typeof part === "string" ? part : Object.values(part)[0]);
const companion = await own("public/pieces/companion.json");
const adhkar = (await read("islam-extension", "shared/dhikr.js")).replaceAll("\\'", "'");
for (const page of companion.dhikr) {
  for (const { lines } of Object.values(page)) {
    for (const { kind, parts } of lines) {
      if (kind === "moment") continue;
      const line = parts.map(plain).join("").replace(/^[“«]\s?|\s?[”»]$/g, "");
      check(adhkar.includes(line), `the Companion: "${line}" isn't in shared/dhikr.js`);
    }
  }
}

const [, pin] = (await read("islam-extension", "shared/hadith.js")).match(/HADITH_PIN = '(\w+)'/);
const dataset = async (edition, entry) =>
  JSON.parse(await get(`https://raw.githubusercontent.com/fawazahmed0/hadith-api/${pin}/editions/${edition}/${entry}.min.json`)).hadiths[0].text;
const EDITIONS = { en: "eng", fr: "fra", ar: "ara" };
for (const [i, [collection, entry]] of companion.entries.entries()) {
  for (const [lang, { lines }] of Object.entries(companion.hadith[i])) {
    const text = await dataset(`${EDITIONS[lang]}-${collection}`, entry);
    for (const { parts } of lines) check(text.includes(parts.map(plain).join("")), `the Companion: ${collection} ${entry} isn't the dataset's in ${lang}`);
  }
}

// Two copies can differ in the marks that turn the direction, the spaces around them, and which of two signs on a
// letter comes first.
const bare = (text) => text.normalize("NFC").replace(/[\u200e\u200f\s]+/g, " ").trim();
const [, deeds] = (await readFile(new URL("../src/rooms/bottom.tsx", import.meta.url), "utf8")).match(/const HADITH = `([^`]+)`/);
check(bare(await dataset("ara-muslim", 4223)).includes(bare(deeds)), "the bottom: Sahih Muslim 1631 isn't the dataset's");

const names = await read("asmaa", "names.js");
for (const { number, arabic, latin, meaning, ref } of (await own("public/pieces/asmaa.json")).names) {
  const at = names.indexOf(`        number: ${number},\n`);
  const entry = names.slice(at, names.indexOf("\n        number: ", at + 9));
  check([arabic, latin, meaning, `ref: "${ref}"`].every((text) => entry.includes(text)), `Asmaa: name ${number} isn't as in names.js`);
}

// ---- what the rooms play and count with ------------------------------------

const { reciters, file } = await own("src/data/pieces/maqra.json");
const sets = new Map((await json("maqra", "manifests/reciters.json")).reciters.map((set) => [set.slug, set]));
const bad = await read("maqra", "manifests/wrong-files.csv");
for (const { name, set } of reciters) {
  if (set) check(sets.get(set)?.name.startsWith(name) && !bad.includes(`${set},${file}`), `Maqra: ${name}'s recording is another one now, or on the list of wrong ones`);
}

const theirs = [...(await read("salaat-widget", "src/lib/cities.ts")).matchAll(/name: '((?:[^'\\]|\\.)*)'.*?countryCode: '(\w+)', lat: ([-\d.]+), lon: ([-\d.]+), timeZone: '([^']+)'/g)];
const ours = new Map(CITIES.map((city) => [`${city.name.replace("’", "'")} ${city.country}`, city]));
check(theirs.length === CITIES.length, `Salaat Widget knows ${theirs.length} cities and the page ${CITIES.length}`);
for (const [, name, country, lat, lon, zone] of theirs) {
  const city = ours.get(`${name.replaceAll("\\'", "'")} ${country}`);
  check(city && city.lat === Number(lat) && city.lon === Number(lon) && city.zone === zone, `${name} isn't where Salaat Widget has it`);
}

console.log(`${checked} things compared, ${wrong} out of date`);
process.exitCode = wrong ? 1 : 0;
