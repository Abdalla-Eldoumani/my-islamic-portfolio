// Counts the figures on the plates again from the projects' own files on GitHub
// and exits 1 when a plate no longer says the same.
//
//   npm run figures
//   npm run figures -- ..      count in clones beside this one instead
//
// The number of reciters in the browser extension comes from live catalogues, so
// nothing here checks it.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { projects } from "../src/data/projects.ts";

const clones = process.argv[2];

async function read(repo, file) {
  if (clones) return readFile(path.join(clones, repo, file), "utf8");
  const url = `https://raw.githubusercontent.com/Abdalla-Eldoumani/${repo}/HEAD/${file}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return response.text();
}

const json = async (repo, file) => JSON.parse(await read(repo, file));
const count = (text, pattern) => text.match(pattern)?.length ?? 0;
const sum = (list, value) => list.reduce((total, item) => total + value(item), 0);
const n = (value) => value.toLocaleString("en-US");

// A figure somebody measured can't be counted, so the project's docs have to say it.
async function quoted(repo, file, inDocs, onPlate) {
  return (await read(repo, file)).includes(inDocs) ? onPlate : `${onPlate} (gone from ${file})`;
}

// Each returns the words its plate has to contain.
const PLATES = {
  "noor-guide": async (repo) => {
    const { modules } = await json(repo, "src/data/content/learning-path.json");
    return [
      `${modules.length} parts`,
      `${sum(modules, (m) => m.lessons.length)} lessons`,
      `${sum(modules, (m) => m.estimatedMinutes)} minutes`,
    ];
  },
  "tajweed-trainer": async (repo) => {
    const pool = await read(repo, "src/lib/question-pool.ts");
    const files = [...pool.matchAll(/"@\/(data\/questions\/[\w-]+)"/g)].map((match) => match[1]);
    const texts = await Promise.all(files.map((file) => read(repo, `src/${file}.ts`)));
    const reciters = count(await read(repo, "src/lib/reciters.ts"), /\{ id: "/g);
    return [
      await quoted(repo, "README.md", "604 pages", "604 pages"),
      `${sum(texts, (text) => count(text, /^ {4}id: "/gm))} practice questions across ${files.length} lesson modules`,
      `${reciters} reciters`,
    ];
  },
  seerah: async (repo) => {
    const eras = await Promise.all(
      ["pre-prophethood", "meccan-era", "medinan-era"].map(async (era) => (await json(repo, `data/events/${era}.json`)).events),
    );
    const events = eras.flat();
    const { citations } = await json(repo, "data/citation-review.json");
    const [before, meccan, medinan] = eras.map((era) => era.length);
    return [
      `${events.length} events: ${before} before prophethood, ${meccan} Meccan, ${medinan} Medinan`,
      `${sum(events, (e) => e.quranReferences.length)} Qur'an passages`,
      `${sum(events, (e) => e.hadithReferences.length)} hadith references to ${Object.keys(citations).length} narrations`,
    ];
  },
  // Eight spaces, because a name's partner in pairedWith has a number too.
  asmaa: async (repo) => [`${count(await read(repo, "names.js"), /^ {8}number: /gm)} names`],
  "islam-extension": async (repo) => [`${count(await read(repo, "shared/dhikr.js"), /^\s*arabic: /gm)} adhkar`],
  "salaat-widget": async (repo) => {
    const constants = await read(repo, "src/lib/constants.ts");
    const methods = constants.slice(constants.indexOf("export const CALCULATION_METHODS"));
    return [
      `${count(methods.slice(0, methods.indexOf("\n};")), /^ {4}displayName: /gm)} calculation methods`,
      `${count(await read(repo, "src/lib/cities.ts"), /\{ name: '/g)} bundled cities`,
      await quoted(repo, "README.md", "Calgary   up to 100 s late", "100 s how far off Asr can be in Calgary"),
    ];
  },
  sukoon: async (repo) => {
    const encode = await read(repo, "sukoon/media/encode.py");
    const audio = encode.slice(encode.indexOf("AUDIO_FORMATS"));
    const [, containers] = (await read(repo, "sukoon/media/compat.py")).match(/VIDEO_CONTAINERS = \(([^)]*)\)/);
    const formats = [count(audio.slice(0, audio.indexOf("\n}")), /^ {4}"\w+":/gm), count(containers, /"\w+"/g)];
    return [
      await quoted(repo, "docs/architecture.md", "Best ran 6.7 times faster than real time", "6.7× faster than real time with Best"),
      await quoted(repo, "README.md", "to 23.2 dB", "23.2 dB speech clarity after Fast"),
      `${formats[0] + formats[1]} output formats: ${formats[0]} for audio and ${formats[1]} for video`,
    ];
  },
  "quran-content": async (repo) => {
    const passages = await json(repo, "verses.json");
    const ayahs = new Set();
    for (const p of passages) for (let a = p.ayah; a <= p.ayah_end; a += 1) ayahs.add(`${p.surah}:${a}`);
    return [
      `${n(ayahs.size)} ayahs covered, in ${n(passages.length)} passages`,
      `${new Set(passages.map((p) => p.reciter)).size} reciters`,
      `${(passages.length / 365.25).toFixed(1)} yrs of daily videos`,
    ];
  },
  maqra: async (repo) => {
    const { reciters } = await json(repo, "manifests/reciters.json");
    const reading = (name) => reciters.filter((set) => set.riwayah === name).length;
    return [
      `${reciters.length} recitation sets: ${reading("hafs")} in Hafs and ${reading("warsh")} in Warsh`,
      await quoted(repo, "README.md", "499,631 files", "499,631 audio files"),
    ];
  },
};

let checked = 0;
let wrong = 0;
for (const { id, facts } of projects) {
  const plate = facts.map((fact) => `${fact.value} ${fact.label}`).join("\n");
  for (const words of await PLATES[id](id)) {
    checked += 1;
    if (plate.includes(words)) continue;
    wrong += 1;
    console.error(`${id}: the plate doesn't say "${words}"`);
  }
}
console.log(`${checked} figures checked on ${projects.length} plates, ${wrong} out of date`);
process.exitCode = wrong ? 1 : 0;
